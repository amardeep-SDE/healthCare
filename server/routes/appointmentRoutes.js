// routes/appointmentRoutes.js
import express from "express";
import {
  bookAppointment,
  getAllAppointments,
  getBookedSlots,
  updateAppointmentStatus,
  cancelAppointment,
  downloadAppointmentReceipt,
} from "../controllers/appointmentController.js";
import { protect, doctorOnly, optionalProtect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/booked-slots", getBookedSlots);
router.route("/").post(optionalProtect, bookAppointment).get(protect, getAllAppointments);
router.get("/:id/receipt", protect, downloadAppointmentReceipt);
router.patch("/:id/status", protect, doctorOnly, updateAppointmentStatus);
router.delete("/:id", protect, cancelAppointment);

export default router;
