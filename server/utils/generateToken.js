// utils/generateToken.js
import jwt from "jsonwebtoken";

export const generateToken = (id, role, sessionId = null) => {
  return jwt.sign(
    { id, role, ...(sessionId ? { sid: sessionId } : {}) },
    process.env.JWT_SECRET || "fallback_secret",
    {
      expiresIn: "30d",
    }
  );
};
