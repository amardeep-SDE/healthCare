// controllers/authController.js
import crypto from "crypto";
import axios from "axios";
import User from "../models/userModel.js";
import { generateToken } from "../utils/generateToken.js";
import { ensurePatientCase } from "../utils/patientCaseHelper.js";

const normalizeLast10Digits = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

const hashResetToken = (rawToken) =>
  crypto.createHash("sha256").update(String(rawToken)).digest("hex");

// @desc    Register a new patient
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User with this email already exists" });
    }

    // Public registration always creates a patient account with a single active session
    const sessionId = crypto.randomUUID();
    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: "patient",
      activeSessionId: sessionId,
    });

    if (user) {
      await ensurePatientCase({
        patientId: user._id,
        name: user.name,
        phone: user.phone,
      });

      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        token: generateToken(user._id, user.role, sessionId),
      });
    } else {
      res.status(400).json({ message: "Invalid user data provided" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Auth user & get token (Patient or Doctor)
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      // Rotate activeSessionId on every login so prior tabs/devices are automatically invalidated
      const sessionId = crypto.randomUUID();
      user.activeSessionId = sessionId;
      await user.save();

      if (user.role === "patient") {
        await ensurePatientCase({
          patientId: user._id,
          name: user.name,
          phone: user.phone,
        });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        bloodGroup: user.bloodGroup,
        token: generateToken(user._id, user.role, sessionId),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.phone = req.body.phone || user.phone;
      if (req.body.age !== undefined) user.age = Number(req.body.age) || user.age;
      user.gender = req.body.gender || user.gender;
      user.bloodGroup = req.body.bloodGroup || user.bloodGroup;
      if (req.body.height !== undefined) user.height = Number(req.body.height) || user.height;
      if (req.body.weight !== undefined) user.weight = Number(req.body.weight) || user.weight;
      if (req.body.address !== undefined) user.address = req.body.address;
      if (req.body.emergencyContact !== undefined) user.emergencyContact = req.body.emergencyContact;

      const updatedUser = await user.save();
      const userObj = updatedUser.toObject();
      delete userObj.password;
      res.json(userObj);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify identity or send reset code for forgotten password
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const phone = String(req.body?.phone || "").trim();

    if (!email) {
      return res.status(400).json({ message: "Registered email address is required." });
    }

    const user = await User.findOne({ email });
    const resendKey = process.env.RESEND_API_KEY;

    if (resendKey) {
      if (user) {
        const otp = String(crypto.randomInt(100000, 999999));
        user.resetPasswordToken = hashResetToken(otp);
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        await axios.post(
          "https://api.resend.com/emails",
          {
            from: process.env.RESEND_FROM_EMAIL || "Dr. Rashi Clinic <onboarding@resend.dev>",
            to: [user.email],
            subject: "Password Reset Code — Dr. Rashi Homeopathy Clinic",
            html: `<p>Hello ${user.name},</p><p>Your password reset code is <strong>${otp}</strong>. It expires in 15 minutes.</p>`,
          },
          {
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            timeout: 8000,
          }
        );
      }

      return res.json({
        mode: "email",
        message: "If an account exists for that email, a 6-digit reset code has been sent.",
      });
    }

    if (!phone) {
      return res.status(400).json({
        message: "Registered phone number is required to verify your account.",
      });
    }

    if (!user) {
      return res.status(400).json({
        message: "Email and registered phone number did not match our patient records.",
      });
    }

    if (user.role === "doctor") {
      return res.status(403).json({
        message:
          "Doctor Admin password reset requires email delivery (RESEND_API_KEY) or server recovery.",
      });
    }

    const inputLast10 = normalizeLast10Digits(phone);
    const savedLast10 = normalizeLast10Digits(user.phone);

    if (inputLast10.length < 10 || inputLast10 !== savedLast10) {
      return res.status(400).json({
        message: "Email and registered phone number did not match our patient records.",
      });
    }

    const resetToken = crypto.randomBytes(24).toString("hex");
    user.resetPasswordToken = hashResetToken(resetToken);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    res.json({
      mode: "verified-phone",
      resetToken,
      message: "Account verified! Please set your new password below.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reset password with verified token/code
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const token = String(req.body?.token || "").trim();
    const newPassword = String(req.body?.newPassword || "");

    if (!email || !token || newPassword.length < 6) {
      return res.status(400).json({
        message: "Valid email, reset code, and a new password (min 6 characters) are required.",
      });
    }

    const user = await User.findOne({
      email,
      resetPasswordToken: hashResetToken(token),
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Reset code or token is invalid or has expired.",
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.activeSessionId = null;
    await user.save();

    res.json({ message: "Password updated successfully! Please sign in with your new password." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Validate whether current token matches DB single active session
// @route   GET /api/auth/session
// @access  Private
export const verifySession = async (req, res) => {
  res.json({
    valid: true,
    userId: req.user._id,
    role: req.user.role,
  });
};

// @desc    Invalidate current active session on explicit logout
// @route   POST /api/auth/logout
// @access  Private
export const logoutUserSession = async (req, res) => {
  try {
    if (req.user?._id) {
      await User.findByIdAndUpdate(req.user._id, { activeSessionId: null });
    }
    res.json({ message: "Signed out successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
