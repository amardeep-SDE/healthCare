// src/components/PortalOverviewModal.jsx
import React from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiX,
  FiCalendar,
  FiActivity,
  FiVideo,
  FiFileText,
  FiPackage,
  FiUsers,
  FiArrowRight,
  FiUser,
  FiCompass,
} from "react-icons/fi";
import { FaUserMd, FaPills, FaLeaf, FaRobot } from "react-icons/fa";
import { useAuthStore } from "../store/useAuthStore";

const PATIENT_FEATURES = [
  {
    titleEn: "Book Consult (₹200 + Razorpay)",
    titleHi: "परामर्श बुकिंग (₹200 + Razorpay)",
    descEn: "Slot picker, promo codes (CARE50 / FIRST20), UPI/Card checkout & Receipt PDF.",
    descHi: "स्लॉट चुनें, कूपन (CARE50) लगाएं और तुरंत PDF रसीद डाउनलोड करें।",
    route: "/appointment",
    icon: FiCalendar,
  },
  {
    titleEn: "Health Meter & Dose Streak",
    titleHi: "हेल्थ मीटर व डोज़ स्ट्रीक",
    descEn: "Symptom severity sliders, daily medicine checklist, 🔥 streak & timeline.",
    descHi: "लक्षण मीटर, रोज़ाना दवा चेकलिस्ट और 7-दिन फ्री फॉलो-अप रिमाइंडर।",
    route: "/patient/dashboard",
    icon: FiActivity,
  },
  {
    titleEn: "Live Video & Socket Chat",
    titleHi: "लाइव वीडियो व चैट रूम",
    descEn: "Real-time WebRTC video/audio, screen share & Socket.io chat with typing status.",
    descHi: "रियल-टाइम वीडियो कॉल, स्क्रीन शेयर और लाइव चैट।",
    route: "/my-appointments",
    icon: FiVideo,
  },
  {
    titleEn: "Dispensary Store & Order Tracking",
    titleHi: "दवा स्टोर व ऑर्डर ट्रैकिंग",
    descEn: "Order remedies via Razorpay, track BlueDart status & download Invoice PDF.",
    descHi: "ऑनलाइन दवा मंगाएं, कूरियर ट्रैक करें और इनवॉइस PDF पाएं।",
    route: "/medicines",
    icon: FaPills,
  },
  {
    titleEn: "My Visits & Health Locker",
    titleHi: "मेरी विज़िट्स व हेल्थ लॉकर",
    descEn: "Upcoming/past visits, official Rx PDFs, and medical profile records.",
    descHi: "अपॉइंटमेंट इतिहास, डिजिटल पर्चे (Rx PDF) और हेल्थ प्रोफ़ाइल।",
    route: "/my-appointments",
    icon: FiFileText,
  },
  {
    titleEn: "Care Estimator & AI Assistant",
    titleHi: "केयर एस्टिमेटर व AI सहायक",
    descEn: "30-sec recovery estimator on Home + 24/7 Rashi Care AI chat bubble.",
    descHi: "होम पेज पर लक्षण जांच और 24/7 Care AI चैटबॉट सहायता।",
    route: "/",
    icon: FaRobot,
  },
];

const DOCTOR_FEATURES = [
  {
    titleEn: "Clinic Control & Revenue KPIs",
    titleHi: "क्लिनिक कंट्रोल व कतार",
    descEn: "Live patient queue, Online/In-Clinic filters, attendance & revenue metrics.",
    descHi: "लाइव मरीज़ कतार, ऑनलाइन/क्लिनिक फ़िल्टर और रेवेन्यू डैशबोर्ड।",
    route: "/doctor/dashboard",
    icon: FaUserMd,
  },
  {
    titleEn: "Digital Prescription Pad (PDF)",
    titleHi: "डिजिटल पर्चा पैड (Rx PDF)",
    descEn: "Issue homeopathic potencies, dosage & dietary rules directly to patient vault.",
    descHi: "सीधे मरीज़ को होम्योपैथिक दवा, पोटेंसी और परहेज़ पर्चा भेजें।",
    route: "/doctor/dashboard",
    icon: FiFileText,
  },
  {
    titleEn: "Patient EMR Directory",
    titleHi: "मरीज़ EMR डायरेक्टरी",
    descEn: "Search all patient case histories and save private clinical doctor notes.",
    descHi: "सभी मरीज़ों का केस रिकॉर्ड खोजें और क्लिनिकल नोट्स सेव करें।",
    route: "/doctor/patients",
    icon: FiUsers,
  },
  {
    titleEn: "Dispensary Dispatch Hub",
    titleHi: "दवा डिस्पैच हब",
    descEn: "Update medicine fulfillment stages: Dispensed → In Transit → Delivered.",
    descHi: "दवा पैकिंग से कूरियर डिलीवरी तक ऑर्डर स्टेटस अपडेट करें।",
    route: "/doctor/orders",
    icon: FiPackage,
  },
  {
    titleEn: "Doctor Consultation Suite",
    titleHi: "डॉक्टर लाइव परामर्श रूम",
    descEn: "WebRTC call, 1-click remedy presets (+ Graphites 200CH) & in-call Rx Pad.",
    descHi: "लाइव वीडियो कॉल, 1-क्लिक दवा टेम्पलेट और इन-कॉल Rx पैड।",
    route: "/doctor/dashboard",
    icon: FiVideo,
  },
];

/**
 * Interactive dual-panel guide showcasing Patient and Doctor Admin functionalities
 * with 1-click role switching and direct navigation.
 */
export const PortalOverviewModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const { isDoctor, isLoggedIn } = useAuthStore();
  const isHi = i18n.language?.startsWith("hi");
  const isDoc = isDoctor();

  const handleOpenFeature = (targetRole, route) => {
    onClose();
    if (targetRole === "doctor" && !isDoc) {
      navigate("/login");
      return;
    }
    if (route !== "/" && route !== "/appointment" && route !== "/medicines" && !isLoggedIn()) {
      navigate("/login");
      return;
    }
    navigate(route);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-5xl max-h-[88vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-7 py-4 sm:py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-purple-950 text-white flex items-center justify-between gap-4 border-b border-indigo-900/60">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/25 border border-indigo-400/40 flex items-center justify-center shrink-0">
                  <FiCompass className="text-xl text-emerald-300" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-xl font-black tracking-tight truncate">
                      {isHi
                        ? "पोर्टल ओवरव्यू: पेशेंट व डॉक्टर सुविधाएं"
                        : "Portal Overview: Patient & Doctor Suites"}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold">
                      {isHi
                        ? `वर्तमान मोड: ${isDoc ? "डॉक्टर एडमिन" : "पेशेंट"}`
                        : `Active: ${isDoc ? "Doctor Admin" : "Patient Mode"}`}
                    </span>
                  </div>
                  <p className="text-xs text-indigo-200 mt-0.5 truncate">
                    {isHi
                      ? "किसी भी फीचर पर क्लिक करें — हम अपने-आप सही मोड खोलकर उस पेज पर ले जाएंगे।"
                      : "Click any feature below — it automatically switches role if needed and opens that tool."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition shrink-0"
                aria-label="Close Portal Overview"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Dual Panel Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-5 bg-slate-50/70 dark:bg-slate-950/60">
              {/* Left: Patient Panel */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-indigo-100 dark:border-slate-800 shadow-sm space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                      <FiUser />
                    </span>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white">
                        {isHi ? "पेशेंट पैनल (Patient Mode)" : "Patient Portal Features"}
                      </h3>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {isHi ? "बुकिंग, हेल्थ ट्रैकिंग व दवा ऑर्डर" : "Booking, tracking, video & dispensary"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenFeature("patient", "/patient/dashboard")}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition"
                  >
                    {isHi ? "खोलें" : "Open Portal"}
                  </button>
                </div>

                <div className="space-y-2">
                  {PATIENT_FEATURES.map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <button
                        key={feat.titleEn}
                        type="button"
                        onClick={() => handleOpenFeature("patient", feat.route)}
                        className="w-full text-left p-3 rounded-xl border border-gray-100 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800/70 transition flex items-start justify-between gap-3 group"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5 text-sm">
                            <Icon />
                          </span>
                          <div className="min-w-0">
                            <span className="block text-xs sm:text-sm font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                              {isHi ? feat.titleHi : feat.titleEn}
                            </span>
                            <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-0.5 leading-snug">
                              {isHi ? feat.descHi : feat.descEn}
                            </span>
                          </div>
                        </div>
                        <FiArrowRight className="text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition shrink-0 mt-1" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Doctor Admin Panel */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-purple-100 dark:border-slate-800 shadow-sm space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                      <FaUserMd />
                    </span>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white">
                        {isHi ? "डॉक्टर एडमिन पैनल (Dr. Rashi)" : "Doctor Admin Suite"}
                      </h3>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {isHi ? "क्लिनिक प्रबंधन, Rx पैड व डिस्पैच" : "Queue, Rx generator, EMR & dispatch"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenFeature("doctor", "/doctor/dashboard")}
                    className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold transition"
                  >
                    {isHi ? "खोलें" : "Open Admin"}
                  </button>
                </div>

                <div className="space-y-2">
                  {DOCTOR_FEATURES.map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <button
                        key={feat.titleEn}
                        type="button"
                        onClick={() => handleOpenFeature("doctor", feat.route)}
                        className="w-full text-left p-3 rounded-xl border border-gray-100 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 hover:bg-purple-50/50 dark:hover:bg-slate-800/70 transition flex items-start justify-between gap-3 group"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 mt-0.5 text-sm">
                            <Icon />
                          </span>
                          <div className="min-w-0">
                            <span className="block text-xs sm:text-sm font-bold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition">
                              {isHi ? feat.titleHi : feat.titleEn}
                            </span>
                            <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-0.5 leading-snug">
                              {isHi ? feat.descHi : feat.descEn}
                            </span>
                          </div>
                        </div>
                        <FiArrowRight className="text-gray-400 group-hover:text-purple-600 group-hover:translate-x-0.5 transition shrink-0 mt-1" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-7 py-3.5 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                <FaLeaf className="text-emerald-500" />
                <span>
                  {isHi
                    ? "आप ऊपर हेडर में '?' (Guide) आइकन से इसे कभी भी दोबारा खोल सकते हैं।"
                    : "Re-open this overview anytime using the '?' Guide icon in the header."}
                </span>
              </span>

              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition shadow-md shadow-indigo-600/20"
              >
                {isHi ? "समझ गया, आगे बढ़ें" : "Got It, Explore Portal"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default PortalOverviewModal;
