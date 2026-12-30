// controllers/appointmentController.js
import Appointment from "../models/appointmentModel.js";
import User from "../models/userModel.js";
import { resolveVerifiedPaymentData } from "../utils/razorpayHelper.js";
import { buildPaymentReceiptPdf } from "../utils/generateReceiptPdf.js";
import { findDocByIdOrCode, updateDocByIdOrCode } from "../utils/mongoLookup.js";
import { buildPatientScopeQuery, isPatientOwner } from "../utils/ownershipHelper.js";
import { ensurePatientCase } from "../utils/patientCaseHelper.js";

const ALLOWED_APPOINTMENT_STATUSES = ["Confirmed", "In Consultation", "Completed", "Cancelled"];

// @desc    Get booked time slots for a date (no patient PII exposed)
// @route   GET /api/appointments/booked-slots?date=YYYY-MM-DD
// @access  Public
export const getBookedSlots = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ message: "date query parameter (YYYY-MM-DD) is required" });
    }
    const taken = await Appointment.find({
      date: String(date).trim(),
      status: { $ne: "Cancelled" },
    }).select("timeSlot -_id");

    res.json({ bookedSlots: taken.map((a) => a.timeSlot) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Book a new consultation (Online or In-Clinic)
// @route   POST /api/appointments
// @access  Public / Patient
export const bookAppointment = async (req, res) => {
  try {
    const {
      patientName,
      patientPhone,
      patientEmail,
      patientAge,
      patientGender,
      date,
      timeSlot,
      mode,
      concern,
      symptoms,
      fee,
      paymentMethod,
    } = req.body;

    if (
      req.user?.role === "doctor" ||
      String(patientEmail || "").trim().toLowerCase() === "dr.rashi.homeopathy@gmail.com"
    ) {
      return res.status(403).json({
        message: "Doctor Admin accounts cannot book consultations with themselves. Switch to a Patient account.",
      });
    }

    if (!patientName?.trim() || !patientPhone?.trim() || !date?.trim() || !timeSlot?.trim() || !concern?.trim()) {
      return res.status(400).json({
        message: "Patient name, phone, date, time slot, and health concern are required.",
      });
    }

    const todayIso = new Date().toISOString().split("T")[0];
    if (String(date).trim() < todayIso) {
      return res.status(400).json({ message: "Cannot book a consultation for a past date." });
    }

    const slotTaken = await Appointment.findOne({
      date: String(date).trim(),
      timeSlot: String(timeSlot).trim(),
      status: { $ne: "Cancelled" },
    });
    if (slotTaken) {
      return res.status(409).json({
        message: `Time slot ${timeSlot} on ${date} is already booked. Please choose another slot.`,
      });
    }

    const paymentCheck = resolveVerifiedPaymentData(req.body);
    if (!paymentCheck.ok) {
      return res.status(paymentCheck.statusCode).json({ message: paymentCheck.message });
    }

    const appointmentCode = `DRR-${Math.floor(1000 + Math.random() * 9000)}`;

    const newAppointment = new Appointment({
      appointmentCode,
      patient: req.user?._id || null,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      patientEmail: patientEmail?.trim() || "",
      patientAge: Number(patientAge) || 26,
      patientGender: patientGender || "Female",
      date: String(date).trim(),
      timeSlot: String(timeSlot).trim(),
      mode: mode || "Online Video",
      concern: concern.trim(),
      symptoms,
      fee: Number(fee) || 200,
      couponCode: req.body.couponCode || null,
      discountAmount: Number(req.body.discountAmount) || 0,
      status: "Confirmed",
      paymentStatus: paymentCheck.paymentStatus,
      paymentMethod: paymentCheck.paymentMethod || paymentMethod || "UPI",
      razorpayOrderId: paymentCheck.razorpayOrderId,
      razorpayPaymentId: paymentCheck.razorpayPaymentId,
      razorpaySignature: paymentCheck.razorpaySignature,
      meetingLink: mode?.includes("Online")
        ? `https://meet.google.com/hpc-${Math.random().toString(36).substring(2, 7)}`
        : null,
      prescriptionGiven: false,
    });

    const saved = await newAppointment.save();

    let linkedPatientId = req.user?._id || null;
    if (!linkedPatientId && patientEmail?.trim()) {
      const matchedUser = await User.findOne({
        email: patientEmail.trim().toLowerCase(),
      }).select("_id");
      if (matchedUser?._id) linkedPatientId = matchedUser._id;
    }

    if (linkedPatientId) {
      await ensurePatientCase({
        patientId: linkedPatientId,
        name: saved.patientName,
        phone: saved.patientPhone,
        concern: saved.concern,
        appointmentDate: saved.date,
        appointmentMode: saved.mode,
      });
    }

    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all appointments (For patient or clinic)
// @route   GET /api/appointments
// @access  Private
export const getAllAppointments = async (req, res) => {
  try {
    const query = buildPatientScopeQuery(req.user, { allowEmailFallback: true });
    const appointments = await Appointment.find(query).sort({ createdAt: -1 });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update appointment status (e.g. Mark Completed / Attending)
// @route   PATCH /api/appointments/:id/status
// @access  Doctor
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ALLOWED_APPOINTMENT_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Invalid appointment status: ${status}` });
    }

    const appointment = await updateDocByIdOrCode(Appointment, id, "appointmentCode", { status });
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    res.json(appointment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel appointment
// @route   DELETE /api/appointments/:id
// @access  Private (Patient owner / Doctor)
export const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await findDocByIdOrCode(Appointment, id, "appointmentCode");

    if (!existing) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    if (
      req.user?.role === "patient" &&
      existing.patient &&
      String(existing.patient) !== String(req.user._id)
    ) {
      return res.status(403).json({ message: "Not authorized to cancel another patient's appointment" });
    }

    if (existing.status === "Completed") {
      return res.status(400).json({ message: "Completed consultations cannot be cancelled." });
    }

    existing.status = "Cancelled";
    const appointment = await existing.save();

    res.json({ message: "Appointment cancelled successfully", appointment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Download PDF payment receipt for an appointment
// @route   GET /api/appointments/:id/receipt
// @access  Public / Patient
export const downloadAppointmentReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = await findDocByIdOrCode(Appointment, id, "appointmentCode");

    if (appointment && req.user && !isPatientOwner(appointment, req.user)) {
      return res.status(403).json({ message: "Not authorized to download this receipt" });
    }

    const receiptData = appointment || {
      appointmentCode: id,
      patientName: req.query.patientName || "Clinic Patient",
      concern: req.query.concern || "Constitutional Consultation",
      date: req.query.date || new Date().toISOString().split("T")[0],
      timeSlot: req.query.slot || "11:30 AM",
      mode: req.query.mode || "Online Video",
      fee: Number(req.query.fee) || 200,
      paymentStatus: "Paid",
      paymentMethod: req.query.paymentMethod || "Razorpay / UPI",
      razorpayPaymentId: req.query.paymentId || null,
      razorpayOrderId: req.query.orderId || null,
    };

    const code = receiptData.appointmentCode || id;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="Receipt-${code}.pdf"`);
    buildPaymentReceiptPdf(receiptData, "appointment", res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
