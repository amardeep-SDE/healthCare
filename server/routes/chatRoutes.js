// routes/chatRoutes.js
import express from "express";
import {
  getMessagesByAppointment,
  saveMessage,
} from "../controllers/chatController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/:appointmentCode", protect, getMessagesByAppointment);
router.post("/", protect, saveMessage);

export default router;
