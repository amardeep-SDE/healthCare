// src/components/WhatsAppButton.jsx
import React from "react";
import { FaWhatsapp } from "react-icons/fa";
import { useTranslation } from "react-i18next";
import { DOCTOR_INFO } from "../data/homeopathyData";

const WhatsAppButton = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith("hi");

  const phoneNumber = (DOCTOR_INFO.whatsapp || "+919876543210").replace(/[^\d]/g, "");
  const message = isHi
    ? "नमस्ते डॉ. राशी! मुझे होम्योपैथिक परामर्श बुक करना है।"
    : "Namaste Dr. Rashi! I would like to book a Homeopathy consultation.";

  return (
    <a
      href={`https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Dr. Rashi on WhatsApp"
      title={isHi ? "व्हाट्सएप परामर्श" : "WhatsApp Consultation"}
      className="fixed bottom-5 left-5 bg-emerald-500 text-white p-3.5 rounded-full shadow-lg shadow-emerald-500/30 hover:bg-emerald-600 hover:scale-105 transition-all duration-300 z-40"
    >
      <FaWhatsapp size={26} />
    </a>
  );
};

export default WhatsAppButton;
