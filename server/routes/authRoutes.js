// routes/authRoutes.js
import express from "express";
import {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  forgotPassword,
  resetPassword,
  verifySession,
  logoutUserSession,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/session", protect, verifySession);
router.post("/logout", protect, logoutUserSession);
router.route("/profile").get(protect, getUserProfile).put(protect, updateUserProfile);

export default router;
