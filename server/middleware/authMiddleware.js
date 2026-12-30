// middleware/authMiddleware.js
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

/**
 * Ensures the JWT's session ID matches the user's single active session in MongoDB.
 * Rejects stale tokens whenever a newer login occurs on another tab or device.
 */
export const validateSessionMatch = (user, decoded) => {
  if (!user) return false;
  if (user.activeSessionId) {
    return Boolean(decoded?.sid && decoded.sid === user.activeSessionId);
  }
  // If user logged out / reset password (activeSessionId === null), reject any session-bound token
  if (decoded?.sid) return false;
  return true;
};

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret");

      const user = await User.findById(decoded.id).select("-password");

      if (!user) {
        return res.status(401).json({ message: "Not authorized, user not found" });
      }

      if (!validateSessionMatch(user, decoded)) {
        return res.status(401).json({
          code: "SESSION_REPLACED",
          message: "Signed out because this account logged in on another tab or device.",
        });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error("JWT Verification Error:", error.message);
      return res.status(401).json({ message: "Not authorized, token invalid or expired" });
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token provided" });
  }
};

// Optional auth: attaches req.user when valid Bearer token is present, otherwise continues
export const optionalProtect = async (req, res, next) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      const token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret");
      const user = await User.findById(decoded.id).select("-password");
      req.user = user && validateSessionMatch(user, decoded) ? user : null;
    } catch {
      req.user = null;
    }
  }
  next();
};

// Enforces that only Dr. Rashi (Doctor Super Admin) can access
export const doctorOnly = (req, res, next) => {
  if (req.user && req.user.role === "doctor") {
    next();
  } else {
    res.status(403).json({ message: "Access denied: Doctor admin privileges required" });
  }
};

// Enforces that only Patient can access
export const patientOnly = (req, res, next) => {
  if (req.user && req.user.role === "patient") {
    next();
  } else {
    res.status(403).json({ message: "Access denied: Patient privileges required" });
  }
};
