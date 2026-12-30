// controllers/prescriptionController.js
import mongoose from "mongoose";
import Prescription from "../models/prescriptionModel.js";
import Appointment from "../models/appointmentModel.js";
import PatientCase from "../models/patientCaseModel.js";
import User from "../models/userModel.js";
import { buildPrescriptionPdf } from "../utils/generatePrescriptionPdf.js";
import { findDocByIdOrCode } from "../utils/mongoLookup.js";
import { buildPatientScopeQuery, isPatientOwner } from "../utils/ownershipHelper.js";

// @desc    Issue a digital prescription
// @route   POST /api/prescriptions
// @access  Doctor
export const issuePrescription = async (req, res) => {
  try {
    const {
      appointmentId,
      patientId,
      patientCaseId,
      patientName,
      diagnosis,
      medicines,
      dietRestrictions,
      followUpDate,
    } = req.body;

    const cleanAppointmentId =
      appointmentId && !String(appointmentId).startsWith("DIR-")
        ? appointmentId
        : null;

    const appointmentDoc = cleanAppointmentId
      ? await findDocByIdOrCode(Appointment, cleanAppointmentId, "appointmentCode")
      : null;

    let resolvedPatientId =
      patientId && mongoose.Types.ObjectId.isValid(patientId) ? patientId : null;

    if (!resolvedPatientId && appointmentDoc?.patient) {
      resolvedPatientId = appointmentDoc.patient;
    }

    if (!resolvedPatientId && appointmentDoc?.patientEmail) {
      const matchedUser = await User.findOne({
        email: String(appointmentDoc.patientEmail).trim().toLowerCase(),
      }).select("_id");
      if (matchedUser?._id) resolvedPatientId = matchedUser._id;
    }

    if (!resolvedPatientId && patientCaseId && mongoose.Types.ObjectId.isValid(patientCaseId)) {
      const caseDoc = await PatientCase.findById(patientCaseId).select("patient");
      if (caseDoc?.patient) resolvedPatientId = caseDoc.patient;
    }

    const rxCode = `RX-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const newPrescription = new Prescription({
      rxCode,
      appointment: appointmentDoc?._id,
      patient: resolvedPatientId || undefined,
      patientName: patientName || appointmentDoc?.patientName || "Patient",
      doctor: "Dr. Rashi Shrivastava (BHMS)",
      diagnosis,
      medicines,
      dietRestrictions,
      followUpDate,
    });

    const saved = await newPrescription.save();

    // Mark appointment as prescription given
    if (appointmentDoc) {
      appointmentDoc.prescriptionGiven = true;
      await appointmentDoc.save();
    }

    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get prescriptions scoped to logged-in patient or all for doctor
// @route   GET /api/prescriptions
// @access  Private (Patient / Doctor)
export const getAllPrescriptions = async (req, res) => {
  try {
    const query = buildPatientScopeQuery(req.user);
    const prescriptions = await Prescription.find(query).sort({ createdAt: -1 });
    res.json(prescriptions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get prescription by ID
// @route   GET /api/prescriptions/:id
// @access  Private (Patient owner / Doctor)
export const getPrescriptionById = async (req, res) => {
  try {
    const rx = await findDocByIdOrCode(Prescription, req.params.id, "rxCode");
    if (!rx) return res.status(404).json({ message: "Prescription not found" });
    if (req.user && !isPatientOwner(rx, req.user)) {
      return res.status(403).json({ message: "Not authorized to view this prescription" });
    }
    res.json(rx);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate & download official Prescription PDF
// @route   GET /api/prescriptions/:id/pdf
// @access  Private (Patient owner / Doctor)
export const downloadPrescriptionPdf = async (req, res) => {
  try {
    const rx = await findDocByIdOrCode(Prescription, req.params.id, "rxCode");

    if (!rx) {
      return res.status(404).json({ message: "Prescription not found" });
    }
    if (req.user && !isPatientOwner(rx, req.user)) {
      return res.status(403).json({ message: "Not authorized to download this prescription" });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="Prescription-${rx.rxCode || "DRR"}.pdf"`
    );

    buildPrescriptionPdf(rx, res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
