// controllers/inquiryController.js
import Inquiry from "../models/inquiryModel.js";

const ALLOWED_INQUIRY_STATUSES = ["New", "Contacted", "Resolved"];

// @desc    Submit a callback request or newsletter subscription
// @route   POST /api/inquiries
// @access  Public
export const createInquiry = async (req, res) => {
  try {
    const type = req.body?.type === "newsletter" ? "newsletter" : "callback";
    const name = String(req.body?.name || "").trim();
    const phone = String(req.body?.phone || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const message = String(req.body?.message || "").trim();

    if (type === "newsletter") {
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 100) {
        return res.status(400).json({ message: "Please provide a valid email address." });
      }

      const existingSubscriber = await Inquiry.findOne({ type: "newsletter", email });
      if (existingSubscriber) {
        return res.json({
          alreadySubscribed: true,
          inquiry: existingSubscriber,
          message: "You are already subscribed to Dr. Rashi's Holistic Health Updates!",
        });
      }

      const savedSubscriber = await Inquiry.create({
        type: "newsletter",
        email,
        status: "Resolved",
      });

      return res.status(201).json({
        inquiry: savedSubscriber,
        message: "Subscribed to Dr. Rashi's Holistic Care Tips!",
      });
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({ message: "Full name (2–60 characters) is required." });
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      return res.status(400).json({ message: "Valid 10-digit phone number is required." });
    }
    if (message.length > 500) {
      return res.status(400).json({ message: "Concern message cannot exceed 500 characters." });
    }

    const saved = await Inquiry.create({
      type: "callback",
      name,
      phone,
      email,
      message,
      status: "New",
    });

    res.status(201).json({
      inquiry: saved,
      message: "Thank you! Dr. Rashi's clinic reception will contact you shortly.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all clinic callback inquiries & newsletter subscribers
// @route   GET /api/inquiries
// @access  Doctor
export const getAllInquiries = async (req, res) => {
  try {
    const inquiries = await Inquiry.find().sort({ createdAt: -1 }).limit(100);
    res.json(inquiries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update callback inquiry status
// @route   PATCH /api/inquiries/:id/status
// @access  Doctor
export const updateInquiryStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!ALLOWED_INQUIRY_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Invalid inquiry status: ${status}` });
    }

    const updated = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: "Inquiry not found" });
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
