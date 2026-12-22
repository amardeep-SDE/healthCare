// routes/patientRoutes.js
import express from "express";
import {
  getPatientsDirectory,
  getPatientCase,
  updateDoctorNote,
  updateSymptomSeverity,
  uploadDocument,
  deleteDocument,
  updatePatientCaseProfile,
} from "../controllers/patientCaseController.js";
import { protect, doctorOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getPatientsDirectory);
router.get("/:id", protect, getPatientCase);
router.patch("/:id/notes", protect, doctorOnly, updateDoctorNote);
router.patch("/:id/profile", protect, updatePatientCaseProfile);
router.patch("/:id/symptoms", protect, updateSymptomSeverity);
router.post("/:id/documents", protect, uploadDocument);
router.delete("/:id/documents/:docId", protect, deleteDocument);

export default router;
