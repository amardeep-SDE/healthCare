// controllers/patientCaseController.js
import PatientCase from "../models/patientCaseModel.js";
import { findDocByIdOrCode, updateDocByIdOrCode } from "../utils/mongoLookup.js";
import { isDoctorUser, isPatientOwner } from "../utils/ownershipHelper.js";
import { formatPatientCaseRecord } from "../utils/patientCaseHelper.js";

// @desc    Get all patients in directory (Supports 1000s of records with search & filter)
// @route   GET /api/patients
// @access  Doctor
export const getPatientsDirectory = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 50 } = req.query;
    const query = {};

    if (!isDoctorUser(req.user)) {
      if (!req.user?._id) {
        return res.json({ patients: [], page: Number(page), totalPages: 0, totalPatients: 0 });
      }
      query.patient = req.user._id;
    }

    if (status && status !== "All") {
      query.treatmentStatus = status;
    }

    if (search) {
      query.$or = [
        { patientName: { $regex: search, $options: "i" } },
        { patientPhone: { $regex: search, $options: "i" } },
        { primaryCondition: { $regex: search, $options: "i" } },
      ];
    }

    const patients = await PatientCase.find(query)
      .populate("patient", "name phone email gender age bloodGroup address avatar")
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await PatientCase.countDocuments(query);

    res.json({
      patients: patients.map(formatPatientCaseRecord),
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      totalPatients: total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a new patient case manually (walk-in or Doctor EMR)
// @route   POST /api/patients
// @access  Doctor
export const createPatientCase = async (req, res) => {
  try {
    const {
      patientName,
      patientPhone,
      primaryCondition,
      treatmentStatus,
      thermalPreference,
      allergies,
      familyHistory,
      currentRemedy,
      doctorNotes,
    } = req.body;

    if (!patientName?.trim() || !patientPhone?.trim() || !primaryCondition?.trim()) {
      return res.status(400).json({
        message: "Patient name, phone number, and primary condition are required.",
      });
    }

    const created = await PatientCase.create({
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      primaryCondition: primaryCondition.trim(),
      treatmentDuration: "Week 1",
      overallImprovement: 0,
      treatmentStatus: treatmentStatus || "Active Treatment",
      thermalPreference: thermalPreference?.trim() || "To be assessed",
      allergies: Array.isArray(allergies) ? allergies : [],
      familyHistory: familyHistory?.trim() || "",
      currentRemedy: currentRemedy?.trim() || "Pending Assessment",
      doctorNotes: doctorNotes?.trim() || "",
      symptomTracker: [
        {
          symptom: primaryCondition.trim(),
          initialSeverity: 7,
          currentSeverity: 7,
          unit: "/ 10",
        },
      ],
    });

    res.status(201).json(formatPatientCaseRecord(created));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get patient case history by ID
// @route   GET /api/patients/:id
// @access  Public / Doctor
export const getPatientCase = async (req, res) => {
  try {
    const patientCase = await findDocByIdOrCode(PatientCase, req.params.id);
    if (!patientCase) {
      return res.status(404).json({ message: "Patient case file not found" });
    }
    if (req.user && !isPatientOwner(patientCase, req.user)) {
      return res.status(403).json({ message: "Not authorized to access this patient case" });
    }
    res.json(patientCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update doctor clinical notes
// @route   PATCH /api/patients/:id/notes
// @access  Doctor
export const updateDoctorNote = async (req, res) => {
  try {
    const { doctorNotes } = req.body;
    const patientCase = await updateDocByIdOrCode(PatientCase, req.params.id, null, {
      doctorNotes,
    });
    if (!patientCase) {
      return res.status(404).json({ message: "Patient case file not found" });
    }
    res.json(patientCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update symptom severity & recalculate recovery rate
// @route   PATCH /api/patients/:id/symptoms
// @access  Public / Patient
export const updateSymptomSeverity = async (req, res) => {
  try {
    const { symptomIndex, severity } = req.body;
    const patientCase = await findDocByIdOrCode(PatientCase, req.params.id);

    if (!patientCase) {
      return res.status(404).json({ message: "Patient case file not found" });
    }
    if (req.user && !isPatientOwner(patientCase, req.user)) {
      return res.status(403).json({ message: "Not authorized to update this patient case" });
    }

    if (patientCase.symptomTracker[symptomIndex]) {
      patientCase.symptomTracker[symptomIndex].currentSeverity = severity;

      // Recalculate overall improvement %
      const totalInitial = patientCase.symptomTracker.reduce((sum, s) => sum + s.initialSeverity, 0);
      const totalCurrent = patientCase.symptomTracker.reduce((sum, s) => sum + s.currentSeverity, 0);
      const improvement =
        totalInitial > 0
          ? Math.round(((totalInitial - totalCurrent) / totalInitial) * 100)
          : 0;

      patientCase.overallImprovement = Math.max(0, Math.min(100, improvement));
      await patientCase.save();
    }

    res.json(patientCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Upload document to Health Locker
// @route   POST /api/patients/:id/documents
// @access  Patient / Doctor
export const uploadDocument = async (req, res) => {
  try {
    const { title, type, fileUrl, size, doctorNotes } = req.body;
    const patientCase = await findDocByIdOrCode(PatientCase, req.params.id);

    if (!patientCase) {
      return res.status(404).json({ message: "Patient case file not found" });
    }
    if (req.user && !isPatientOwner(patientCase, req.user)) {
      return res.status(403).json({ message: "Not authorized to modify this Health Locker" });
    }

    patientCase.documents.unshift({
      title,
      type: type || "Lab Report (PDF)",
      fileUrl,
      size: size || "1.5 MB",
      doctorNotes,
      date: new Date().toISOString().split("T")[0],
    });

    await patientCase.save();
    res.status(201).json(patientCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete document from Health Locker
// @route   DELETE /api/patients/:id/documents/:docId
// @access  Patient / Doctor
export const deleteDocument = async (req, res) => {
  try {
    const { id, docId } = req.params;
    const patientCase = await findDocByIdOrCode(PatientCase, id);

    if (!patientCase) {
      return res.status(404).json({ message: "Patient case file not found" });
    }
    if (req.user && !isPatientOwner(patientCase, req.user)) {
      return res.status(403).json({ message: "Not authorized to delete documents from this Health Locker" });
    }

    const beforeCount = patientCase.documents.length;
    patientCase.documents = patientCase.documents.filter(
      (doc) => String(doc._id) !== docId && doc.docCode !== docId
    );

    if (patientCase.documents.length === beforeCount) {
      return res.status(404).json({ message: "Document not found" });
    }

    await patientCase.save();
    res.json(patientCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Sync basic patient details on PatientCase
// @route   PATCH /api/patients/:id/profile
// @access  Patient / Doctor
export const updatePatientCaseProfile = async (req, res) => {
  try {
    const { name, phone, thermalPreference, allergies, chronicConditions, familyHistory, dietHabits, sleepQuality } =
      req.body;
    const patientCase = await findDocByIdOrCode(PatientCase, req.params.id);
    if (!patientCase) {
      return res.status(404).json({ message: "Patient case file not found" });
    }
    if (req.user && !isPatientOwner(patientCase, req.user)) {
      return res.status(403).json({ message: "Not authorized to update this patient case" });
    }

    if (name) patientCase.patientName = name;
    if (phone) patientCase.patientPhone = phone;
    if (thermalPreference) patientCase.thermalPreference = thermalPreference;
    if (Array.isArray(allergies)) patientCase.allergies = allergies;
    if (Array.isArray(chronicConditions)) patientCase.chronicConditions = chronicConditions;
    if (familyHistory !== undefined) patientCase.familyHistory = familyHistory;
    if (dietHabits !== undefined) patientCase.dietHabits = dietHabits;
    if (sleepQuality !== undefined) patientCase.sleepQuality = sleepQuality;

    await patientCase.save();
    res.json(patientCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
