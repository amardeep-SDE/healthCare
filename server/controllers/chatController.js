// controllers/chatController.js
import Message from "../models/messageModel.js";
import Appointment from "../models/appointmentModel.js";
import { findDocByIdOrCode } from "../utils/mongoLookup.js";
import { isDoctorUser, isPatientOwner } from "../utils/ownershipHelper.js";

const verifyConsultationAccess = async (appointmentCode, user) => {
  if (!user) return true;
  const appointment = await findDocByIdOrCode(Appointment, appointmentCode, "appointmentCode");
  if (!appointment) return isDoctorUser(user);
  return isPatientOwner(appointment, user);
};

// @desc    Get chat history for a consultation
// @route   GET /api/chat/:appointmentCode
// @access  Private (Patient owner / Doctor)
export const getMessagesByAppointment = async (req, res) => {
  try {
    const allowed = await verifyConsultationAccess(req.params.appointmentCode, req.user);
    if (!allowed) {
      return res.status(403).json({ message: "Not authorized to view this consultation chat" });
    }

    const messages = await Message.find({
      appointmentCode: req.params.appointmentCode,
    }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Save a chat message
// @route   POST /api/chat
// @access  Private (Patient owner / Doctor)
export const saveMessage = async (req, res) => {
  try {
    const { appointmentCode, sender, senderRole, text, attachment, attachmentUrl } = req.body;

    const allowed = await verifyConsultationAccess(appointmentCode, req.user);
    if (!allowed) {
      return res.status(403).json({ message: "Not authorized to post in this consultation chat" });
    }

    const resolvedRole = req.user
      ? isDoctorUser(req.user)
        ? "doctor"
        : "patient"
      : senderRole || "patient";

    const message = new Message({
      appointmentCode,
      sender: req.user?.name || sender,
      senderRole: resolvedRole,
      text,
      attachment,
      attachmentUrl,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });

    const saved = await message.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
