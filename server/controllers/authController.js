// controllers/authController.js
import crypto from "crypto";
import User from "../models/userModel.js";
import { generateToken } from "../utils/generateToken.js";
import { ensurePatientCase } from "../utils/patientCaseHelper.js";
import {
  isEmailConfigured,
  sendClinicEmail,
  sendLoginAlertEmail,
  sendOtpEmail,
} from "../utils/emailService.js";
import {
  isFirebaseAdminConfigured,
  verifyFirebaseIdToken,
} from "../utils/firebaseAdmin.js";

const normalizeLast10Digits = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const hashResetToken = (rawToken) =>
  crypto.createHash("sha256").update(String(rawToken)).digest("hex");

const extractRequestMeta = (req) => ({
  ip:
    req?.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req?.ip ||
    "Unknown",
  userAgent: req?.headers?.["user-agent"] || "Web Browser",
});

const triggerNonBlockingLoginAlert = (user, req) => {
  if (!user?.email || !isEmailConfigured()) return;
  const { ip, userAgent } = extractRequestMeta(req);
  sendLoginAlertEmail({
    to: user.email,
    name: user.name,
    role: user.role,
    userAgent,
    ip,
  }).catch(() => {});
};

const buildAuthResponse = (user, sessionId, extra = {}) => ({
  _id: user._id,
  name: user.name,
  email: user.email || "",
  phone: user.phone,
  role: user.role,
  avatar: user.avatar,
  bloodGroup: user.bloodGroup,
  isEmailVerified: Boolean(user.isEmailVerified),
  isPhoneVerified: Boolean(user.isPhoneVerified),
  authProviders: user.authProviders?.length ? user.authProviders : ["password"],
  token: generateToken(user._id, user.role, sessionId),
  ...extra,
});

const findUserByIdentifier = async (rawIdentifier) => {
  const trimmed = String(rawIdentifier || "").trim();
  if (!trimmed) return null;

  if (trimmed.includes("@")) {
    return User.findOne({ email: trimmed.toLowerCase() });
  }

  const digits = normalizeLast10Digits(trimmed);
  if (digits.length >= 10) {
    return User.findOne({ $or: [{ phoneDigits: digits }, { phone: trimmed }] });
  }
  return User.findOne({ phone: trimmed });
};

const mapFirebaseProvider = (signInProvider) => {
  if (signInProvider === "google.com") return "google";
  if (signInProvider === "facebook.com") return "facebook";
  if (signInProvider === "phone") return "phone";
  return "google";
};

// @desc    Register a new patient (Email is optional for phone-only / elderly patients)
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const trimmedName = String(req.body?.name || "").trim();
    const trimmedEmail = String(req.body?.email || "").trim().toLowerCase();
    const trimmedPhone = String(req.body?.phone || "").trim();
    const rawPassword = String(req.body?.password || "");
    const firebasePhoneToken = req.body?.firebasePhoneToken;
    const sendEmailOtp = req.body?.sendEmailOtp !== false;

    const phoneDigits = normalizeLast10Digits(trimmedPhone);

    if (!trimmedName) {
      return res.status(400).json({ message: "Full name is required." });
    }
    if (phoneDigits.length < 10) {
      return res
        .status(400)
        .json({ message: "A valid 10-digit mobile number is required." });
    }
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      return res
        .status(400)
        .json({ message: "Please enter a valid email address." });
    }
    if (!firebasePhoneToken && rawPassword.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long.",
      });
    }

    const phoneExists = await User.findOne({
      $or: [{ phoneDigits }, { phone: trimmedPhone }],
    });
    if (phoneExists) {
      return res
        .status(400)
        .json({ message: "An account with this mobile number already exists." });
    }

    if (trimmedEmail) {
      const emailExists = await User.findOne({ email: trimmedEmail });
      if (emailExists) {
        return res
          .status(400)
          .json({ message: "User with this email already exists." });
      }
    }

    let isPhoneVerified = false;
    let firebaseUid;
    const authProviders = rawPassword ? ["password"] : [];

    if (firebasePhoneToken) {
      if (!isFirebaseAdminConfigured()) {
        return res.status(503).json({
          message: "Phone OTP verification service is not configured on the server.",
        });
      }
      const decoded = await verifyFirebaseIdToken(firebasePhoneToken);
      const tokenPhoneDigits = normalizeLast10Digits(decoded.phone_number || "");
      if (!tokenPhoneDigits || tokenPhoneDigits !== phoneDigits) {
        return res.status(400).json({
          message: "Verified OTP phone number does not match the submitted number.",
        });
      }
      isPhoneVerified = true;
      firebaseUid = decoded.uid;
      if (!authProviders.includes("phone")) authProviders.push("phone");
    }

    // Public registration always creates a patient account with a single active session
    const sessionId = crypto.randomUUID();
    const userPayload = {
      name: trimmedName,
      email: trimmedEmail || undefined,
      phone: trimmedPhone,
      password: rawPassword || undefined,
      role: "patient",
      authProviders: authProviders.length ? authProviders : ["password"],
      isPhoneVerified,
      isEmailVerified: false,
      activeSessionId: sessionId,
    };
    if (firebaseUid) userPayload.firebaseUid = firebaseUid;

    let pendingEmailOtp = null;
    if (trimmedEmail && sendEmailOtp && isEmailConfigured()) {
      pendingEmailOtp = String(crypto.randomInt(100000, 999999));
      userPayload.otpHash = hashResetToken(pendingEmailOtp);
      userPayload.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
      userPayload.otpChannel = "email";
    }

    const user = await User.create(userPayload);

    await ensurePatientCase({
      patientId: user._id,
      name: user.name,
      phone: user.phone,
    });

    let emailOtpSent = false;
    if (pendingEmailOtp && user.email) {
      const result = await sendOtpEmail({
        to: user.email,
        name: user.name,
        otp: pendingEmailOtp,
        purpose: "Patient Account Verification",
      });
      emailOtpSent = result.sent;
    }

    return res.status(201).json(
      buildAuthResponse(user, sessionId, {
        emailOtpSent,
      })
    );
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Auth user & get token (Patient by Email/Phone or Doctor Admin)
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const rawIdentifier = String(
      req.body?.identifier || req.body?.email || ""
    ).trim();
    const password = String(req.body?.password || "");

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        message: "Please enter your email or mobile number and password.",
      });
    }

    const user = await findUserByIdentifier(rawIdentifier);

    if (!user) {
      return res
        .status(401)
        .json({ message: "Invalid email/mobile number or password." });
    }

    if (!user.password) {
      return res.status(401).json({
        message:
          "This account uses Google, Facebook, or Phone OTP sign-in. Please use those options below.",
      });
    }

    if (!(await user.matchPassword(password))) {
      return res
        .status(401)
        .json({ message: "Invalid email/mobile number or password." });
    }

    // Rotate activeSessionId on every login so prior tabs/devices are automatically invalidated
    const sessionId = crypto.randomUUID();
    user.activeSessionId = sessionId;
    await user.save();

    if (user.role === "patient") {
      await ensurePatientCase({
        patientId: user._id,
        name: user.name,
        phone: user.phone === "Not Provided" ? "" : user.phone,
      });
    }

    triggerNonBlockingLoginAlert(user, req);

    return res.json(buildAuthResponse(user, sessionId));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Send or resend 6-digit email verification OTP
// @route   POST /api/auth/send-otp
// @access  Public / Optional Auth
export const sendVerificationOtp = async (req, res) => {
  try {
    const targetEmail = String(req.body?.email || req.user?.email || "")
      .trim()
      .toLowerCase();

    if (!targetEmail || !isValidEmail(targetEmail)) {
      return res
        .status(400)
        .json({ message: "A valid email address is required to send OTP." });
    }

    if (!isEmailConfigured()) {
      return res.status(503).json({
        message:
          "Email OTP service is not configured yet. You can verify via Phone SMS OTP instead.",
      });
    }

    const user = req.user?._id
      ? await User.findById(req.user._id)
      : await User.findOne({ email: targetEmail });

    if (!user) {
      return res
        .status(404)
        .json({ message: "No account found for that email address." });
    }

    if (!user.email) {
      user.email = targetEmail;
    }

    const otp = String(crypto.randomInt(100000, 999999));
    user.otpHash = hashResetToken(otp);
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.otpChannel = "email";
    await user.save();

    const delivery = await sendOtpEmail({
      to: targetEmail,
      name: user.name,
      otp,
      purpose: "Patient Account Verification",
    });

    if (!delivery.sent) {
      return res.status(502).json({
        message: "Unable to deliver OTP email right now. Please try Phone OTP instead.",
      });
    }

    return res.json({
      sent: true,
      channel: "email",
      message: "6-digit verification OTP sent to your email.",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Verify patient account via Email OTP or Firebase Phone SMS OTP token
// @route   POST /api/auth/verify-otp
// @access  Public / Optional Auth
export const verifyAccountOtp = async (req, res) => {
  try {
    const firebaseIdToken = req.body?.firebaseIdToken;

    if (firebaseIdToken) {
      if (!isFirebaseAdminConfigured()) {
        return res.status(503).json({
          message: "Firebase Phone OTP verification is not configured on the server.",
        });
      }
      const decoded = await verifyFirebaseIdToken(firebaseIdToken);
      const tokenPhoneDigits = normalizeLast10Digits(decoded.phone_number || "");
      if (!tokenPhoneDigits) {
        return res
          .status(400)
          .json({ message: "Phone number missing in verified OTP token." });
      }

      const user = req.user?._id
        ? await User.findById(req.user._id)
        : await User.findOne({ phoneDigits: tokenPhoneDigits });

      if (!user) {
        return res
          .status(404)
          .json({ message: "No account matched that verified phone number." });
      }

      user.isPhoneVerified = true;
      user.firebaseUid = user.firebaseUid || decoded.uid;
      if (!user.authProviders?.includes("phone")) {
        user.authProviders = [...(user.authProviders || []), "phone"];
      }
      await user.save();

      return res.json({
        verified: true,
        channel: "phone",
        isEmailVerified: Boolean(user.isEmailVerified),
        isPhoneVerified: true,
        message: "Mobile number verified successfully.",
      });
    }

    const email = String(req.body?.email || req.user?.email || "")
      .trim()
      .toLowerCase();
    const otp = String(req.body?.otp || "").trim();

    if (!email || !isValidEmail(email) || otp.length < 4) {
      return res.status(400).json({
        message: "Valid email and 6-digit OTP code are required.",
      });
    }

    const user = await User.findOne({
      email,
      otpHash: hashResetToken(otp),
      otpExpires: { $gt: new Date() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Invalid or expired verification OTP." });
    }

    user.isEmailVerified = true;
    user.otpHash = undefined;
    user.otpExpires = undefined;
    user.otpChannel = undefined;
    await user.save();

    return res.json({
      verified: true,
      channel: "email",
      isEmailVerified: true,
      isPhoneVerified: Boolean(user.isPhoneVerified),
      message: "Email verified successfully.",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Sign in / Sign up Patient via Firebase Auth (Google, Facebook, or Phone OTP)
// @route   POST /api/auth/firebase
// @access  Public
export const firebaseSocialOrPhoneAuth = async (req, res) => {
  try {
    const idToken = String(req.body?.idToken || "").trim();
    if (!idToken) {
      return res.status(400).json({ message: "Firebase ID token is required." });
    }

    if (!isFirebaseAdminConfigured()) {
      return res.status(503).json({
        message:
          "Social / Phone OTP login is not configured on the server yet.",
      });
    }

    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(idToken);
    } catch {
      return res
        .status(401)
        .json({ message: "Invalid or expired authentication token." });
    }

    const signInProvider = mapFirebaseProvider(
      decoded.firebase?.sign_in_provider
    );
    const tokenEmail = decoded.email
      ? String(decoded.email).trim().toLowerCase()
      : "";
    const tokenPhone = decoded.phone_number
      ? String(decoded.phone_number).trim()
      : "";
    const bodyPhone = String(req.body?.phone || "").trim();
    const resolvedPhone = tokenPhone || bodyPhone || "Not Provided";
    const resolvedDigits = normalizeLast10Digits(resolvedPhone);

    const matchConditions = [{ firebaseUid: decoded.uid }];
    if (tokenEmail) matchConditions.push({ email: tokenEmail });
    if (resolvedDigits.length >= 10) {
      matchConditions.push({ phoneDigits: resolvedDigits });
    }

    let user = await User.findOne({ $or: matchConditions });

    // Strictly block Doctor Admin takeover or login via social/phone providers
    if (user && user.role === "doctor") {
      return res.status(403).json({
        message:
          "Doctor Admin accounts must sign in with email and password.",
      });
    }

    const sessionId = crypto.randomUUID();

    if (!user) {
      const displayName =
        String(req.body?.name || decoded.name || "").trim() ||
        (tokenEmail ? tokenEmail.split("@")[0] : "Patient User");

      user = await User.create({
        name: displayName,
        email: tokenEmail || undefined,
        phone: resolvedPhone,
        role: "patient",
        firebaseUid: decoded.uid,
        authProviders: [signInProvider],
        avatar: decoded.picture || "",
        isEmailVerified: Boolean(tokenEmail && decoded.email_verified),
        isPhoneVerified: Boolean(tokenPhone),
        activeSessionId: sessionId,
      });
    } else {
      user.firebaseUid = user.firebaseUid || decoded.uid;
      if (!user.authProviders?.includes(signInProvider)) {
        user.authProviders = [...(user.authProviders || []), signInProvider];
      }
      if (tokenEmail && !user.email) user.email = tokenEmail;
      if (tokenEmail && decoded.email_verified) user.isEmailVerified = true;
      if (tokenPhone) {
        user.isPhoneVerified = true;
        if (!user.phone || user.phone === "Not Provided") {
          user.phone = tokenPhone;
        }
      }
      if (decoded.picture && !user.avatar) user.avatar = decoded.picture;
      user.activeSessionId = sessionId;
      await user.save();
    }

    await ensurePatientCase({
      patientId: user._id,
      name: user.name,
      phone: user.phone === "Not Provided" ? "" : user.phone,
    });

    triggerNonBlockingLoginAlert(user, req);

    return res.json(buildAuthResponse(user, sessionId));
  } catch (error) {
    return res.status(500).json({ message: error.message });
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
      if (req.body.phone && req.body.phone !== user.phone) {
        user.phone = req.body.phone;
        user.isPhoneVerified = false;
      }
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
      delete userObj.otpHash;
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

    if (isEmailConfigured()) {
      if (user) {
        const otp = String(crypto.randomInt(100000, 999999));
        user.resetPasswordToken = hashResetToken(otp);
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        await sendClinicEmail({
          to: user.email,
          subject: "Password Reset Code — Dr. Rashi Homeopathy Clinic",
          text: `Hello ${user.name}, your password reset code is ${otp}. It expires in 15 minutes.`,
          html: `<p>Hello ${user.name},</p><p>Your password reset code is <strong>${otp}</strong>. It expires in 15 minutes.</p>`,
        });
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
          "Doctor Admin password reset requires email delivery (RESEND_API_KEY or SMTP) or server recovery.",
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

    return res.json({
      mode: "verified-phone",
      resetToken,
      message: "Account verified! Please set your new password below.",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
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
    isEmailVerified: Boolean(req.user.isEmailVerified),
    isPhoneVerified: Boolean(req.user.isPhoneVerified),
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
