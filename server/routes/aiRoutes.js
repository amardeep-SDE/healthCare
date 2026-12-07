// routes/aiRoutes.js
import express from "express";
import { getAiStatus, chatWithClinicAI } from "../controllers/aiController.js";

const router = express.Router();

router.get("/status", getAiStatus);
router.post("/chat", chatWithClinicAI);

export default router;
