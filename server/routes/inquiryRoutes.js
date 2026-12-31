// routes/inquiryRoutes.js
import express from "express";
import {
  createInquiry,
  getAllInquiries,
  updateInquiryStatus,
} from "../controllers/inquiryController.js";
import { protect, doctorOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(createInquiry).get(protect, doctorOnly, getAllInquiries);
router.patch("/:id/status", protect, doctorOnly, updateInquiryStatus);

export default router;
