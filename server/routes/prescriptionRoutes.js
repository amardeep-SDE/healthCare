// routes/prescriptionRoutes.js
import express from "express";
import {
  issuePrescription,
  getAllPrescriptions,
  getPrescriptionById,
  downloadPrescriptionPdf,
} from "../controllers/prescriptionController.js";
import { protect, doctorOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(protect, doctorOnly, issuePrescription).get(protect, getAllPrescriptions);
router.get("/:id/pdf", protect, downloadPrescriptionPdf);
router.get("/:id", protect, getPrescriptionById);

export default router;
