// controllers/aiController.js
import { askGeminiClinicAI } from "../utils/aiClinicHelper.js";

// @desc    Get active AI assistant provider status
// @route   GET /api/ai/status
// @access  Public
export const getAiStatus = (req, res) => {
  const geminiEnabled = Boolean(process.env.GEMINI_API_KEY?.trim());
  res.json({
    provider: geminiEnabled ? "gemini" : "clinic-assistant",
    geminiEnabled,
  });
};

// @desc    Chat with Rashi Care AI assistant
// @route   POST /api/ai/chat
// @access  Public
export const chatWithClinicAI = async (req, res) => {
  try {
    const { message, history = [], language = "en" } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: "Message text is required." });
    }

    const result = await askGeminiClinicAI({
      message: String(message).trim(),
      history,
      language,
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message || "AI assistant error" });
  }
};
