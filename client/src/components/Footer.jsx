// src/components/Footer.jsx
import React from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FaInstagram,
  FaLinkedinIn,
  FaWhatsapp,
  FaArrowRight,
  FaShieldAlt,
} from "react-icons/fa";
import {
  FiCalendar,
  FiClock,
  FiMail,
  FiMapPin,
  FiPhoneCall,
  FiCheckCircle,
  FiTag,
} from "react-icons/fi";
import { DOCTOR_INFO } from "../data/homeopathyData";
import { api } from "../services/api";
import { FieldError } from "./common/FieldError";
import { FIELD_LIMITS, getEmailRules } from "../utils/formValidation";
import toast from "react-hot-toast";

export const Footer = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language?.startsWith("hi");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onTouched",
    defaultValues: { email: "" },
  });

  const onSubscribe = async (values) => {
    try {
      const result = await api.submitInquiry({
        type: "newsletter",
        email: values.email.trim(),
      });
      toast.success(
        isHi
          ? result?.alreadySubscribed
            ? "आप पहले से ही क्लिनिक अपडेट्स से जुड़े हैं!"
            : "डॉ. राशी के हेल्थ टिप्स से जुड़ने के लिए धन्यवाद!"
          : result?.message || "Subscribed to Dr. Rashi's Holistic Care Tips!",
        { icon: "🌿" }
      );
      reset();
    } catch (err) {
      toast.error(err?.message || "Could not subscribe right now.");
    }
  };

  return (
    <footer className="relative bg-slate-50 dark:bg-slate-950 text-gray-700 dark:text-gray-300 border-t border-gray-200/80 dark:border-slate-800/80 overflow-hidden">
      {/* Subtle Ambient Top Glow */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-2/3 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 sm:pb-10">
        {/* 1. TOP CLINIC CTA & TRUST BANNER */}
        <div className="mb-12 p-5 sm:p-7 rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 text-white border border-indigo-800/50 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">
              <FiCheckCircle />
              {isHi ? "100% सुरक्षित व स्टेरॉयड-मुक्त उपचार" : "100% Non-Toxic • Steroid-Free Care"}
            </span>
            <h3 className="text-lg sm:text-2xl font-black tracking-tight">
              {isHi
                ? "जड़ से स्वस्थ होने की शुरुआत आज ही करें"
                : "Ready for Gentle, Root-Cause Healing?"}
            </h3>
            <p className="text-xs sm:text-sm text-indigo-200 max-w-2xl">
              {isHi
                ? "डॉ. राशी श्रीवास्तव (BHMS) के साथ 30-मिनट वीडियो परामर्श बुक करें — डिजिटल पर्चा PDF व 7-दिन का फ्री फॉलो-अप शामिल।"
                : "Book a 30-min video consult with Dr. Rashi Shrivastava (BHMS) — includes Rx PDF & free 7-day follow-up."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto shrink-0">
            <Link
              to="/appointment"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/20 transition hover:scale-[1.02]"
            >
              <FiCalendar />
              <span>{isHi ? "परामर्श बुक करें (₹200)" : "Book Consult (₹200)"}</span>
            </Link>
            <Link
              to="/medicines"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm transition"
            >
              <span>{isHi ? "दवा स्टोर देखें" : "Explore Dispensary"}</span>
              <FaArrowRight className="text-xs" />
            </Link>
          </div>
        </div>

        {/* 2. MAIN FOOTER COLUMNS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Col 1: Brand Identity & Social */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="w-11 h-11 rounded-2xl overflow-hidden bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 ring-2 ring-indigo-500/30 group-hover:scale-105 transition">
                <img
                  src="/pwa-192x192.png?v=2"
                  alt="Dr. Rashi"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-gray-950 dark:text-white text-lg tracking-tight">
                    Dr. Rashi
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[9px] font-extrabold border border-indigo-200/70 dark:border-indigo-800/70">
                    BHMS
                  </span>
                </div>
                <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium block">
                  {DOCTOR_INFO.regNo}
                </span>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              {t("footer.about") ||
                "Dr. Rashi Shrivastava (BHMS) offers classical constitutional homeopathy with pan-India video tele-consultations and pure dispensary remedies."}
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://wa.me/919560797333"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-9 h-9 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-600 dark:text-emerald-400 hover:text-white border border-emerald-500/25 flex items-center justify-center transition"
              >
                <FaWhatsapp size={16} />
              </a>
              <a
                href="https://www.linkedin.com/in/amardeepdwivedi/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="w-9 h-9 rounded-xl bg-gray-200/80 dark:bg-slate-800 hover:bg-[#0072b1] text-gray-700 dark:text-gray-300 hover:text-white flex items-center justify-center transition"
              >
                <FaLinkedinIn size={15} />
              </a>
              <a
                href="#top"
                aria-label="Instagram"
                className="w-9 h-9 rounded-xl bg-gray-200/80 dark:bg-slate-800 hover:bg-[#d62976] text-gray-700 dark:text-gray-300 hover:text-white flex items-center justify-center transition"
              >
                <FaInstagram size={15} />
              </a>
            </div>
          </div>

          {/* Col 2: Patient Portal Links */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-gray-900 dark:text-white mb-4">
              {isHi ? "पेशेंट सेवाएँ" : "Clinic Services"}
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link to="/appointment" className="footer-link hover:text-indigo-600 dark:hover:text-indigo-400">
                  {isHi ? "परामर्श बुक करें (₹200)" : "Book Video Consult"}
                </Link>
              </li>
              <li>
                <Link to="/medicines" className="footer-link hover:text-indigo-600 dark:hover:text-indigo-400">
                  {isHi ? "दवा डिस्पेंसरी" : "Dispensary Store"}
                </Link>
              </li>
              <li>
                <Link to="/patient/dashboard" className="footer-link hover:text-indigo-600 dark:hover:text-indigo-400">
                  {isHi ? "हेल्थ मीटर व स्ट्रीक" : "Health Meter"}
                </Link>
              </li>
              <li>
                <Link to="/my-appointments" className="footer-link hover:text-indigo-600 dark:hover:text-indigo-400">
                  {isHi ? "मेरी विज़िट्स व Rx PDF" : "My Visits & Rx PDF"}
                </Link>
              </li>
              <li>
                <Link to="/orders" className="footer-link hover:text-indigo-600 dark:hover:text-indigo-400">
                  {isHi ? "ऑर्डर ट्रैक करें" : "Track Orders"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Clinic Contact & Hours */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-gray-900 dark:text-white mb-4">
              {isHi ? "क्लिनिक संपर्क" : "Clinic & Hours"}
            </h4>
            <div className="space-y-2.5 text-xs text-gray-600 dark:text-gray-400">
              <p className="flex items-start gap-2">
                <FiMapPin className="text-indigo-500 shrink-0 mt-0.5 text-sm" />
                <span>{DOCTOR_INFO.clinicAddress}</span>
              </p>
              <p className="flex items-start gap-2">
                <FiClock className="text-emerald-500 shrink-0 mt-0.5 text-sm" />
                <span>{DOCTOR_INFO.clinicTimings}</span>
              </p>
              <a
                href={`tel:${DOCTOR_INFO.phone}`}
                className="flex items-center gap-2 hover:text-indigo-600 dark:hover:text-indigo-400 transition font-semibold"
              >
                <FiPhoneCall className="text-indigo-500 shrink-0 text-sm" />
                <span>{DOCTOR_INFO.phone}</span>
              </a>
              <a
                href={`mailto:${DOCTOR_INFO.email}`}
                className="flex items-center gap-2 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
              >
                <FiMail className="text-indigo-500 shrink-0 text-sm" />
                <span>{DOCTOR_INFO.email}</span>
              </a>
            </div>
          </div>

          {/* Col 4: Newsletter + Coupon Card */}
          <div className="lg:col-span-3 space-y-4">
            <div>
              <h4 className="text-sm font-extrabold uppercase tracking-wider text-gray-900 dark:text-white mb-2">
                {t("footer.newsletter.title") || (isHi ? "हेल्थ अपडेट्स" : "Holistic Health Tips")}
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                {t("footer.newsletter.desc") ||
                  "Get seasonal homeopathic immunity guides and clinic updates."}
              </p>

              <form noValidate onSubmit={handleSubmit(onSubscribe)} className="space-y-1">
                <div className="flex items-center">
                  <input
                    type="email"
                    maxLength={FIELD_LIMITS.EMAIL_MAX}
                    {...register("email", getEmailRules())}
                    className={`w-full px-3.5 py-2.5 rounded-l-xl text-xs border ${
                      errors.email ? "border-rose-400" : "border-gray-300 dark:border-slate-700"
                    } bg-white dark:bg-slate-900 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none placeholder:text-gray-400`}
                    placeholder={t("footer.newsletter.placeholder") || "Enter your email..."}
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-r-xl transition flex items-center justify-center shrink-0 disabled:opacity-50"
                    aria-label="Subscribe"
                  >
                    <FaArrowRight className="text-sm" />
                  </button>
                </div>
                <FieldError message={errors.email?.message} />
              </form>
            </div>

            <div className="p-3 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center gap-2.5 text-xs">
              <FiTag className="text-indigo-600 dark:text-indigo-400 shrink-0 text-base" />
              <div className="min-w-0">
                <span className="font-bold text-gray-900 dark:text-white block">
                  {isHi ? "प्रोमो कोड: CARE50 / FIRST20" : "Use Code: CARE50 or FIRST20"}
                </span>
                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                  {isHi ? "चेकआउट पर ₹50 तक छूट पाएं" : "Save on consults & dispensary orders"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. BOTTOM COPYRIGHT BAR (Extra horizontal padding clears floating buttons) */}
        <div className="mt-10 pt-5 border-t border-gray-200 dark:border-slate-800/90 flex flex-col md:flex-row gap-3 items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-2 sm:px-14 md:px-20 lg:px-24">
          <p className="text-center md:text-left">
            © {new Date().getFullYear()} {DOCTOR_INFO.name} (BHMS).{" "}
            {t("footer.copyright") || "All rights reserved."}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <FaShieldAlt className="text-[11px]" /> Razorpay Secured
            </span>
            <Link to="/appointment" className="footer-link hover:text-indigo-600 dark:hover:text-indigo-400">
              {t("footer.privacy") || "Privacy"}
            </Link>
            <Link to="/patient/profile" className="footer-link hover:text-indigo-600 dark:hover:text-indigo-400">
              {t("footer.terms") || "Terms"}
            </Link>
            <Link to="/doctor/dashboard" className="footer-link hover:text-indigo-600 dark:hover:text-indigo-400">
              Doctor Suite
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
