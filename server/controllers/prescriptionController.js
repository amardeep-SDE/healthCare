// controllers/prescriptionController.js
import Prescription from "../models/prescriptionModel.js";
import Appointment from "../models/appointmentModel.js";
import { buildPrescriptionPdf } from "../utils/generatePrescriptionPdf.js";
import { findDocByIdOrCode, updateDocByIdOrCode } from "../utils/mongoLookup.js";

// @desc    Issue a digital prescription
// @route   POST /api/prescriptions
// @access  Doctor
export const issuePrescription = async (req, res) => {
  try {
    const {
      appointmentId,
      patientName,
      diagnosis,
      medicines,
      dietRestrictions,
      followUpDate,
    } = req.body;

    const rxCode = `RX-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const newPrescription = new Prescription({
      rxCode,
      patientName: patientName || "Patient",
      doctor: "Dr. Rashi Shrivastava (BHMS)",
      diagnosis,
      medicines,
      dietRestrictions,
      followUpDate,
    });

    const saved = await newPrescription.save();

    // Mark appointment as prescription given
    if (appointmentId) {
      await updateDocByIdOrCode(Appointment, appointmentId, "appointmentCode", {
        prescriptionGiven: true,
      });
    }

    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all prescriptions
// @route   GET /api/prescriptions
// @access  Public / Patient
export const getAllPrescriptions = async (req, res) => {
  try {
    const prescriptions = await Prescription.find().sort({ createdAt: -1 });
    res.json(prescriptions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get prescription by ID
// @route   GET /api/prescriptions/:id
// @access  Public
export const getPrescriptionById = async (req, res) => {
  try {
    const rx = await findDocByIdOrCode(Prescription, req.params.id, "rxCode");
    if (!rx) return res.status(404).json({ message: "Prescription not found" });
    res.json(rx);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate & download official Prescription PDF
// @route   GET /api/prescriptions/:id/pdf
// @access  Private / Patient / Doctor
export const downloadPrescriptionPdf = async (req, res) => {
  try {
    const rx = await findDocByIdOrCode(Prescription, req.params.id, "rxCode");

    if (!rx) {
      return res.status(404).json({ message: "Prescription not found" });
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
