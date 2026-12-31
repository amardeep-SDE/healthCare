// models/inquiryModel.js
import mongoose from "mongoose";

const inquirySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["callback", "newsletter"],
      default: "callback",
    },
    name: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    message: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["New", "Contacted", "Resolved"],
      default: "New",
    },
  },
  { timestamps: true }
);

const Inquiry = mongoose.model("Inquiry", inquirySchema);
export default Inquiry;
