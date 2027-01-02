// models/userModel.js
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const normalizePhoneDigits = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: true, trim: true },
    phoneDigits: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    password: { type: String, required: false },
    role: {
      type: String,
      enum: ["patient", "doctor"],
      default: "patient",
    },
    authProviders: {
      type: [String],
      enum: ["password", "google", "facebook", "phone"],
      default: ["password"],
    },
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
    },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    otpHash: { type: String },
    otpExpires: { type: Date },
    otpChannel: { type: String, enum: ["email", "phone"] },
    avatar: {
      type: String,
      default: "",
    },
    age: { type: Number },
    gender: { type: String, enum: ["Female", "Male", "Other"], default: "Female" },
    bloodGroup: { type: String, default: "O+" },
    height: { type: Number, default: 165 }, // cm
    weight: { type: Number, default: 58 }, // kg
    address: { type: String, default: "" },
    emergencyContact: { type: String, default: "" },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    activeSessionId: { type: String, default: null },
  },
  { timestamps: true }
);

// Keep blank email undefined so MongoDB's sparse unique index allows phone-only patients
userSchema.pre("validate", function (next) {
  if (!this.email || !String(this.email).trim()) {
    this.email = undefined;
  }
  const normalized = normalizePhoneDigits(this.phone);
  this.phoneDigits = normalized || undefined;
  next();
});

// Encrypt password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password") || !this.password) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password || !enteredPassword) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;
