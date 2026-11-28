// src/components/Header.jsx
import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiShoppingCart,
  FiUser,
  FiRefreshCw,
  FiUsers,
  FiPackage,
  FiCalendar,
  FiPhoneCall,
  FiCheckCircle,
  FiActivity,
  FiChevronDown,
  FiClock,
  FiFileText,
  FiArrowRight,
  FiShield,
  FiLogOut,
  FiVideo,
} from "react-icons/fi";
import { FaUserMd, FaPills, FaLeaf, FaWhatsapp } from "react-icons/fa";
import { AiOutlineMenu, AiOutlineClose } from "react-icons/ai";
import ThemeToggle from "../components/ThemeToggle";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../store/useAuthStore";
import { useCartStore } from "../store/useCartStore";
import { DOCTOR_INFO } from "../data/homeopathyData";

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isRecordsOpen, setIsRecordsOpen] = useState(false);

  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { user, isDoctor, switchRole } = useAuthStore();
  const { getCartCount, setIsCartOpen } = useCartStore();

  const profileRef = useRef(null);
  const recordsRef = useRef(null);

  const cartCount = getCartCount();
  const isDoc = isDoctor();
  const isHi = i18n.language?.startsWith("hi");

  // Scroll detection for navbar styling
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
  }, [isMenuOpen]);

  // Close dropdowns on route change
  useEffect(() => {
    setIsProfileOpen(false);
    setIsRecordsOpen(false);
    setIsMenuOpen(false);
  }, [location.pathname]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
      if (recordsRef.current && !recordsRef.current.contains(e.target)) {
        setIsRecordsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const switchLanguage = (lang) => {
    i18n.changeLanguage(lang);
    try {
      localStorage.setItem("i18nextLng", lang);
    } catch (e) {}
  };

  const activeAvatar = isDoc
    ? "/doctor-rashi.jpg"
    : user?.avatar || "/patient-ananya.jpg";

  return (
    <section className="sticky top-0 z-50 transition-all duration-300">

      {/* 1. TOP LIVE DOCTOR STATUS & CLINIC HELPLINE STRIP */}
      <div
        className={`bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white text-[11px] py-1.5 px-3 sm:px-6 transition-all duration-300 border-b border-indigo-900/40 ${
          isScrolled ? "hidden md:hidden lg:hidden" : "block"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          
          {/* Live Availability Badge */}
          <div className="flex items-center gap-2 truncate">
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{isHi ? "डॉ. राशी ऑनलाइन उपलब्ध हैं" : "Dr. Rashi Online Available"}</span>
            </span>

            <span className="text-indigo-300/60 hidden sm:inline">•</span>

            <span className="text-indigo-200 hidden sm:inline truncate text-[11px]">
              {isHi
                ? "शास्त्रीय होम्योपैथी (BHMS) • 100% प्राकृतिक उपचार • बिना किसी साइड-इफेक्ट"
                : "Classical Homeopathy Care (BHMS) • 100% Gentle & Non-Toxic"}
            </span>
          </div>

          {/* Quick Helpline Actions */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0 text-indigo-200">
            <span className="hidden lg:flex items-center gap-1.5 text-[11px]">
              <FiClock className="text-indigo-400" />
              <span>{isHi ? "सोम–शनि: 10AM – 7:30PM" : "Mon–Sat: 10AM – 7:30PM"}</span>
            </span>

            <a
              href={`tel:${DOCTOR_INFO?.phone || "+919876543210"}`}
              className="hidden md:flex items-center gap-1 font-semibold text-indigo-200 hover:text-white transition"
              title="Clinic Phone"
            >
              <FiPhoneCall className="text-indigo-400 text-xs" />
              <span>+91 98765 43210</span>
            </a>

            <a
              href="https://wa.me/919876543210"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 font-bold text-emerald-400 hover:text-emerald-300 transition"
              title="Chat on WhatsApp"
            >
              <FaWhatsapp className="text-xs" />
              <span>{isHi ? "व्हाट्सएप परामर्श" : "WhatsApp Chat"}</span>
            </a>
          </div>

        </div>
      </div>

      {/* 2. MAIN FLOATING GLASSMORPHIC NAVBAR */}
      <header
        className={`transition-all duration-300 border-b ${
          isScrolled
            ? "bg-white/92 dark:bg-slate-950/92 backdrop-blur-xl shadow-lg shadow-black/5 dark:shadow-black/20 border-gray-200/80 dark:border-slate-800/80 py-2 sm:py-2.5"
            : "bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-gray-100 dark:border-slate-900 py-3"
        }`}
      >
        <div className="flex items-center justify-between px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">

          {/* A. Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 text-white shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-300">
              <FaLeaf className="text-lg" />
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[7px] font-black text-white">
                ✓
              </span>
            </div>

            <div className="flex flex-col text-left">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-gray-950 dark:text-white text-base sm:text-lg leading-tight tracking-tight">
                  Dr. Rashi
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-[9px] font-extrabold uppercase tracking-wider border border-indigo-200/60 dark:border-indigo-800/60">
                  BHMS
                </span>
              </div>
              <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                {isDoc ? "Doctor Admin Suite" : (isHi ? "शास्त्रीय होम्योपैथिक क्लिनिक" : "Homeopathic Tele-Clinic")}
              </span>
            </div>
          </Link>

          {/* B. Middle Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {isDoc ? (
              /* DOCTOR (SUPER ADMIN) NAVIGATION */
              <>
                <Link
                  to="/"
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                    location.pathname === "/"
                      ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                      : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                  }`}
                >
                  {t("nav.home") || "Home"}
                </Link>

                <Link
                  to="/doctor/dashboard"
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                    location.pathname === "/doctor/dashboard"
                      ? "text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/70 font-bold border border-purple-200/60 dark:border-purple-800/60"
                      : "text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50/50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <FaUserMd className="text-purple-600 dark:text-purple-400 text-xs" />
                  <span>{t("nav.clinicControl") || "Clinic Control"}</span>
                </Link>

                <Link
                  to="/doctor/patients"
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                    location.pathname === "/doctor/patients"
                      ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                      : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <FiUsers className="text-indigo-600 dark:text-indigo-400 text-xs" />
                  <span>{t("nav.patientEMR") || "Patient EMR"}</span>
                </Link>

                <Link
                  to="/doctor/orders"
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                    location.pathname === "/doctor/orders"
                      ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                      : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <FaPills className="text-indigo-600 dark:text-indigo-400 text-xs" />
                  <span>{t("nav.dispensaryDispatch") || "Dispensary Dispatch"}</span>
                </Link>
              </>
            ) : (
              /* PATIENT NAVIGATION */
              <>
                <Link
                  to="/"
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                    location.pathname === "/"
                      ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                      : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                  }`}
                >
                  {t("nav.home") || "Home"}
                </Link>

                {/* Elevated Primary Booking CTA */}
                <Link
                  to="/appointment"
                  className={`relative px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-2 shadow-sm ${
                    location.pathname === "/appointment"
                      ? "bg-indigo-700 text-white shadow-indigo-500/30 ring-2 ring-indigo-400"
                      : "bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-indigo-500/25 hover:scale-[1.02] active:scale-[0.98]"
                  }`}
                >
                  <FiCalendar className="text-sm" />
                  <span>{t("nav.bookConsult") || "Book Consult"}</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[10px] font-black shadow-xs">
                    ₹200
                  </span>
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                  </span>
                </Link>

                <Link
                  to="/medicines"
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                    location.pathname === "/medicines"
                      ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                      : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <FaPills className="text-indigo-600 dark:text-indigo-400 text-xs" />
                  <span>{t("nav.dispensary") || "Dispensary"}</span>
                </Link>

                {/* Health Records & Visits Dropdown */}
                <div className="relative" ref={recordsRef}>
                  <button
                    onClick={() => setIsRecordsOpen(!isRecordsOpen)}
                    className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 ${
                      isRecordsOpen ||
                      ["/patient/dashboard", "/patient/profile", "/my-appointments", "/orders"].includes(
                        location.pathname
                      )
                        ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                        : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <FiActivity className="text-indigo-600 dark:text-indigo-400 text-xs" />
                    <span>{isHi ? "केयर रिकॉर्ड्स" : "Care Records"}</span>
                    <FiChevronDown
                      className={`text-xs transition-transform duration-200 ${
                        isRecordsOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isRecordsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.96 }}
                        transition={{ duration: 0.15 }}
                        className="absolute top-full left-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/90 dark:border-slate-800 shadow-2xl p-2 z-50 space-y-1 text-left backdrop-blur-xl"
                      >
                        <Link
                          to="/patient/dashboard"
                          onClick={() => setIsRecordsOpen(false)}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-indigo-50/80 dark:hover:bg-slate-800 text-gray-800 dark:text-gray-200 transition group"
                        >
                          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-sm shrink-0 group-hover:scale-105 transition">
                            <FiActivity />
                          </div>
                          <div>
                            <span className="block text-xs font-bold text-gray-900 dark:text-white">
                              {t("nav.healthMeter") || "Health Meter"}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                              {isHi ? "लक्षण व रिकवरी ट्रैकिंग" : "Track symptoms & progress"}
                            </span>
                          </div>
                        </Link>

                        <Link
                          to="/patient/profile"
                          onClick={() => setIsRecordsOpen(false)}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-indigo-50/80 dark:hover:bg-slate-800 text-gray-800 dark:text-gray-200 transition group"
                        >
                          <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center text-sm shrink-0 group-hover:scale-105 transition">
                            <FiUser />
                          </div>
                          <div>
                            <span className="block text-xs font-bold text-gray-900 dark:text-white">
                              {t("nav.medicalProfile") || "Medical Profile"}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                              {isHi ? "डिजिटल हेल्थ लॉकर" : "Health Locker & EMR"}
                            </span>
                          </div>
                        </Link>

                        <Link
                          to="/my-appointments"
                          onClick={() => setIsRecordsOpen(false)}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-indigo-50/80 dark:hover:bg-slate-800 text-gray-800 dark:text-gray-200 transition group"
                        >
                          <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm shrink-0 group-hover:scale-105 transition">
                            <FiCalendar />
                          </div>
                          <div>
                            <span className="block text-xs font-bold text-gray-900 dark:text-white">
                              {t("nav.myVisits") || "My Visits"}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                              {isHi ? "परामर्श व डिजिटल पर्चे" : "Consults & Prescriptions"}
                            </span>
                          </div>
                        </Link>

                        <Link
                          to="/orders"
                          onClick={() => setIsRecordsOpen(false)}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-indigo-50/80 dark:hover:bg-slate-800 text-gray-800 dark:text-gray-200 transition group"
                        >
                          <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center text-sm shrink-0 group-hover:scale-105 transition">
                            <FiPackage />
                          </div>
                          <div>
                            <span className="block text-xs font-bold text-gray-900 dark:text-white">
                              {t("nav.trackOrders") || "Track Orders"}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                              {isHi ? "दवा कूरियर स्थिति" : "Medicine dispatch status"}
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </nav>

          {/* C. Right Controls Group */}
          <div className="hidden md:flex items-center space-x-2 xl:space-x-3 shrink-0">

            {/* Segmented Interactive Role Switcher Toggle */}
            <div
              onClick={() => switchRole(isDoc ? "patient" : "doctor")}
              title="Click to toggle between Doctor Admin and Patient mode"
              className="cursor-pointer p-0.5 rounded-full bg-gray-100 dark:bg-slate-900 border border-gray-200/90 dark:border-slate-800 flex items-center text-[11px] font-bold select-none shrink-0 transition hover:border-indigo-300 dark:hover:border-slate-700"
            >
              <div
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all duration-200 ${
                  isDoc
                    ? "bg-purple-600 text-white shadow-xs"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-800"
                }`}
              >
                <FaUserMd className="text-[10px]" />
                <span>{isHi ? "डॉ. राशी" : "Doctor"}</span>
              </div>

              <div
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all duration-200 ${
                  !isDoc
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-800"
                }`}
              >
                <FiUser className="text-[10px]" />
                <span>{isHi ? "मरीज़" : "Patient"}</span>
              </div>
            </div>

            {/* Dispensary Cart Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition shrink-0"
              aria-label="Dispensary Cart"
              title="View Dispensary Cart"
            >
              <FiShoppingCart size={19} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center animate-bounce shadow-xs">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Theme Toggle Button */}
            <ThemeToggle />

            {/* Language Switcher Pill */}
            <div className="flex items-center gap-0.5 border border-gray-200 dark:border-slate-700 p-0.5 rounded-full text-xs font-semibold bg-gray-50/70 dark:bg-slate-900/70 shrink-0">
              <button
                onClick={() => switchLanguage("en")}
                className={`transition px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  i18n.language?.startsWith("en")
                    ? "text-indigo-600 dark:text-indigo-300 bg-white dark:bg-slate-800 shadow-2xs"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                EN
              </button>
              <button
                onClick={() => switchLanguage("hi")}
                className={`transition px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  i18n.language?.startsWith("hi")
                    ? "text-indigo-600 dark:text-indigo-300 bg-white dark:bg-slate-800 shadow-2xs"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                हिन्दी
              </button>
            </div>

            {/* Active User Avatar & Interactive Profile Dropdown */}
            <div className="relative shrink-0" ref={profileRef}>
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-2 pl-1 group shrink-0 focus:outline-none"
                title="Account Menu"
              >
                <div className="relative w-9 h-9 min-w-[36px] min-h-[36px] max-w-[36px] max-h-[36px] shrink-0">
                  <img
                    src={activeAvatar}
                    alt={user?.name || "Active User"}
                    className={`w-9 h-9 min-w-[36px] min-h-[36px] max-w-[36px] max-h-[36px] aspect-square rounded-full object-cover border-2 shadow-sm transition group-hover:ring-2 shrink-0 ${
                      isDoc
                        ? "border-purple-500 group-hover:ring-purple-400"
                        : "border-indigo-500 group-hover:ring-indigo-400"
                    }`}
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                </div>

                <div className="hidden 2xl:flex flex-col text-left leading-none">
                  <span className="text-xs font-bold text-gray-900 dark:text-white truncate max-w-[100px]">
                    {isDoc ? "Dr. Rashi" : user?.name || "Ananya S."}
                  </span>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {isDoc ? "Super Admin" : "Active Patient"}
                  </span>
                </div>

                <FiChevronDown
                  className={`hidden 2xl:block text-xs text-gray-400 transition-transform duration-200 ${
                    isProfileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Profile Card Popup */}
              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-72 rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-2xl p-4 z-50 space-y-3"
                  >
                    {/* User Card Header */}
                    <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
                      <img
                        src={activeAvatar}
                        alt="Avatar"
                        className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white truncate">
                          {isDoc ? "Dr. Rashi Shrivastava" : user?.name || "Ananya Sharma"}
                        </h4>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                          {isDoc ? "dr.rashi.homeopathy@gmail.com" : user?.email || "ananya.sharma@example.com"}
                        </p>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[9px] font-bold ${
                            isDoc
                              ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                              : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                          }`}
                        >
                          {isDoc ? "Doctor Admin" : "Verified Patient"}
                        </span>
                      </div>
                    </div>

                    {/* Role Switcher in Profile Menu */}
                    <button
                      onClick={() => {
                        switchRole(isDoc ? "patient" : "doctor");
                        setIsProfileOpen(false);
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 text-xs font-semibold text-gray-800 dark:text-gray-200 transition"
                    >
                      <span className="flex items-center gap-2">
                        <FiRefreshCw className="text-indigo-600 dark:text-indigo-400" />
                        <span>{isDoc ? "Switch to Patient Mode" : "Switch to Doctor Admin"}</span>
                      </span>
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                        Toggle
                      </span>
                    </button>

                    {/* Direct Links */}
                    <div className="space-y-1 text-xs font-medium">
                      <Link
                        to={isDoc ? "/doctor/dashboard" : "/patient/profile"}
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition"
                      >
                        <FiUser className="text-indigo-600 dark:text-indigo-400" />
                        <span>{isDoc ? "Admin Control Panel" : "My Health Locker & Profile"}</span>
                      </Link>

                      <Link
                        to="/my-appointments"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition"
                      >
                        <FiCalendar className="text-indigo-600 dark:text-indigo-400" />
                        <span>{isDoc ? "Consultation Schedule" : "My Consultations & Prescriptions"}</span>
                      </Link>

                      <Link
                        to="/orders"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition"
                      >
                        <FiPackage className="text-indigo-600 dark:text-indigo-400" />
                        <span>{isDoc ? "Medicine Dispatch Hub" : "Dispensary Orders"}</span>
                      </Link>
                    </div>

                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>

          {/* D. Mobile Hamburger & Cart Triggers */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
              aria-label="Dispensary Cart"
            >
              <FiShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              className="p-2 rounded-xl text-gray-800 dark:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open Navigation Menu"
            >
              <AiOutlineMenu size={24} />
            </button>
          </div>

        </div>
      </header>

      {/* 3. MOBILE FULL SLIDE DRAWER (Rendered via React Portal) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isMenuOpen && (
              <div className="fixed inset-0 z-[99999] lg:hidden">
                {/* Backdrop Blur Overlay */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsMenuOpen(false)}
                  className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                />

                {/* Drawer Panel */}
                <motion.div
                  initial={{ x: "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "100%" }}
                  transition={{ type: "spring", damping: 25, stiffness: 250 }}
                  className="fixed inset-y-0 right-0 w-full max-w-xs sm:max-w-sm bg-white dark:bg-slate-900 shadow-2xl flex flex-col p-6 space-y-5 text-gray-900 dark:text-white overflow-y-auto"
                >
                  {/* Top Bar inside Drawer */}
                  <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-sm shadow">
                        DR
                      </div>
                      <div>
                        <span className="font-bold text-sm block">Dr. Rashi Homeopathy</span>
                        <span className="text-[10px] text-gray-500 dark:text-gray-400">BHMS Certified Clinic</span>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsMenuOpen(false)}
                      className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition"
                      aria-label="Close navigation menu"
                    >
                      <AiOutlineClose size={22} />
                    </button>
                  </div>

                  {/* Doctor Online Presence Card */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 to-indigo-500/10 border border-emerald-500/20 flex items-center gap-3">
                    <img
                      src="/doctor-rashi.jpg"
                      alt="Dr. Rashi"
                      className="w-11 h-11 rounded-full object-cover border-2 border-emerald-500 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                          Dr. Rashi Shrivastava
                        </span>
                        <FiCheckCircle className="text-emerald-500 text-xs shrink-0" />
                      </div>
                      <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>{isHi ? "वीडियो परामर्श हेतु उपलब्ध" : "Available for Video Consult"}</span>
                      </span>
                    </div>
                  </div>

                  {/* Active User Card & Mode Switcher */}
                  <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-slate-800/80 border border-indigo-100 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={activeAvatar}
                          alt="User"
                          className="w-8 h-8 rounded-full object-cover border border-indigo-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-gray-900 dark:text-white block truncate">
                            {isDoc ? "Dr. Rashi Shrivastava" : user?.name || "Ananya Sharma"}
                          </span>
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold block">
                            {isDoc ? "Super Admin" : "Active Patient"}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          switchRole(isDoc ? "patient" : "doctor");
                          setIsMenuOpen(false);
                        }}
                        className="py-1 px-2.5 rounded-lg bg-indigo-600 text-white text-[11px] font-bold shadow-2xs hover:bg-indigo-700 transition"
                      >
                        {isHi ? "मोड बदलें" : "Switch"}
                      </button>
                    </div>
                  </div>

                  {/* Navigation Links Group */}
                  <div className="flex flex-col space-y-1 font-semibold text-sm">
                    <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider px-2 pt-1">
                      {isHi ? "क्लिनिकल सेवाएँ" : "Clinical Services"}
                    </span>

                    <Link
                      to="/"
                      onClick={() => setIsMenuOpen(false)}
                      className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition text-gray-800 dark:text-gray-200"
                    >
                      <FaLeaf className="text-indigo-600 dark:text-indigo-400 text-xs" />
                      <span>{t("nav.home") || "Home"}</span>
                    </Link>

                    {!isDoc && (
                      <Link
                        to="/appointment"
                        onClick={() => setIsMenuOpen(false)}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between font-bold shadow-xs transition"
                      >
                        <span className="flex items-center gap-2.5">
                          <FiCalendar />
                          <span>{t("nav.bookConsult") || "Book Consult"}</span>
                        </span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                          ₹200
                        </span>
                      </Link>
                    )}

                    <Link
                      to="/medicines"
                      onClick={() => setIsMenuOpen(false)}
                      className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition text-gray-800 dark:text-gray-200"
                    >
                      <FaPills className="text-indigo-600 dark:text-indigo-400 text-xs" />
                      <span>{t("nav.dispensary") || "Dispensary"}</span>
                    </Link>

                    {/* Section 2: Health Records / Admin Panel */}
                    <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider px-2 pt-3">
                      {isDoc ? (isHi ? "क्लिनिक प्रबंधन" : "Clinic Management") : (isHi ? "स्वास्थ्य रिकॉर्ड्स" : "Health Records")}
                    </span>

                    {isDoc ? (
                      <>
                        <Link
                          to="/doctor/dashboard"
                          onClick={() => setIsMenuOpen(false)}
                          className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400 transition"
                        >
                          <FaUserMd /> {t("nav.clinicControl") || "Clinic Control"}
                        </Link>
                        <Link
                          to="/doctor/patients"
                          onClick={() => setIsMenuOpen(false)}
                          className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition text-gray-800 dark:text-gray-200"
                        >
                          <FiUsers /> {t("nav.patientEMR") || "Patient EMR"}
                        </Link>
                        <Link
                          to="/doctor/orders"
                          onClick={() => setIsMenuOpen(false)}
                          className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition text-gray-800 dark:text-gray-200"
                        >
                          <FaPills /> {t("nav.dispensaryDispatch") || "Dispensary Dispatch"}
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/patient/dashboard"
                          onClick={() => setIsMenuOpen(false)}
                          className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition text-gray-800 dark:text-gray-200"
                        >
                          <FiActivity className="text-indigo-600 dark:text-indigo-400" />
                          <span>{t("nav.healthMeter") || "Health Meter"}</span>
                        </Link>
                        <Link
                          to="/patient/profile"
                          onClick={() => setIsMenuOpen(false)}
                          className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition text-gray-800 dark:text-gray-200"
                        >
                          <FiUser className="text-indigo-600 dark:text-indigo-400" />
                          <span>{t("nav.medicalProfile") || "Medical Profile"}</span>
                        </Link>
                        <Link
                          to="/my-appointments"
                          onClick={() => setIsMenuOpen(false)}
                          className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition text-gray-800 dark:text-gray-200"
                        >
                          <FiCalendar className="text-indigo-600 dark:text-indigo-400" />
                          <span>{t("nav.myVisits") || "My Visits"}</span>
                        </Link>
                        <Link
                          to="/orders"
                          onClick={() => setIsMenuOpen(false)}
                          className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition text-gray-800 dark:text-gray-200"
                        >
                          <FiPackage className="text-indigo-600 dark:text-indigo-400" />
                          <span>{t("nav.trackOrders") || "Track Orders"}</span>
                        </Link>
                      </>
                    )}
                  </div>

                  {/* Direct Contact CTAs */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href="https://wa.me/919876543210"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center gap-1.5 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition hover:bg-emerald-100/60"
                    >
                      <FaWhatsapp className="text-sm text-emerald-600 dark:text-emerald-400" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={`tel:${DOCTOR_INFO?.phone || "+919876543210"}`}
                      className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center gap-1.5 text-indigo-800 dark:text-indigo-300 text-xs font-bold transition hover:bg-indigo-100/60"
                    >
                      <FiPhoneCall className="text-sm text-indigo-600 dark:text-indigo-400" />
                      <span>{isHi ? "कॉल करें" : "Call Clinic"}</span>
                    </a>
                  </div>

                  {/* Drawer Footer Controls */}
                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between mt-auto">
                    <ThemeToggle />
                    <div className="flex items-center gap-1 text-xs font-semibold">
                      <button
                        onClick={() => switchLanguage("en")}
                        className={`px-3 py-1.5 rounded-xl transition ${
                          i18n.language?.startsWith("en")
                            ? "bg-indigo-600 text-white font-bold shadow-xs"
                            : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        }`}
                      >
                        English
                      </button>
                      <span className="text-gray-300 dark:text-gray-600">|</span>
                      <button
                        onClick={() => switchLanguage("hi")}
                        className={`px-3 py-1.5 rounded-xl transition ${
                          i18n.language?.startsWith("hi")
                            ? "bg-indigo-600 text-white font-bold shadow-xs"
                            : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        }`}
                      >
                        हिन्दी
                      </button>
                    </div>
                  </div>

                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

    </section>
  );
};

export default Header;
