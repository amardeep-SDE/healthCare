// src/components/Header.jsx
import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
  FiSearch,
  FiArrowRight,
  FiShield,
  FiX,
  FiHelpCircle,
} from "react-icons/fi";
import { FaUserMd, FaPills, FaLeaf, FaWhatsapp } from "react-icons/fa";
import { AiOutlineMenu, AiOutlineClose } from "react-icons/ai";
import ThemeToggle from "../components/ThemeToggle";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../store/useAuthStore";
import { useCartStore } from "../store/useCartStore";
import { DOCTOR_INFO, HEALTH_CONCERNS } from "../data/homeopathyData";
import PortalOverviewModal from "./PortalOverviewModal";

const OVERVIEW_STORAGE_KEY = "hp_portal_overview_seen_v1";

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isRecordsOpen, setIsRecordsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isOverviewOpen, setIsOverviewOpen] = useState(() => {
    try {
      return localStorage.getItem(OVERVIEW_STORAGE_KEY) !== "true";
    } catch {
      return true;
    }
  });

  const handleCloseOverview = () => {
    setIsOverviewOpen(false);
    try {
      localStorage.setItem(OVERVIEW_STORAGE_KEY, "true");
    } catch {
      // Ignore storage errors
    }
  };

  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isDoctor, switchRole } = useAuthStore();
  const { getCartCount, setIsCartOpen } = useCartStore();

  const profileRef = useRef(null);
  const recordsRef = useRef(null);
  const searchInputRef = useRef(null);

  const cartCount = getCartCount();
  const isDoc = isDoctor();
  const isHi = i18n.language?.startsWith("hi");

  // Scroll detection for floating island effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Keyboard shortcut (Ctrl+K or Cmd+K) to open Quick Search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Auto focus search input when modal opens
  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [isSearchOpen]);

  // Prevent background scroll when mobile menu, search modal, or overview modal is open
  useEffect(() => {
    if (isMenuOpen || isSearchOpen || isOverviewOpen) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
  }, [isMenuOpen, isSearchOpen, isOverviewOpen]);

  // Close all popups on route change
  useEffect(() => {
    setIsProfileOpen(false);
    setIsRecordsOpen(false);
    setIsMenuOpen(false);
    setIsSearchOpen(false);
    setSearchQuery("");
  }, [location.pathname]);

  // Click outside to close profile and records dropdowns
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
    } catch {
      // Ignore storage errors
    }
  };

  const activeAvatar = isDoc
    ? "/doctor-rashi.jpg"
    : user?.avatar || "/patient-ananya.jpg";

  // Quick Search items filter
  const searchResults = (HEALTH_CONCERNS || []).filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.desc?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <section className="sticky top-0 z-50 transition-all duration-300 bg-white/85 dark:bg-slate-950/90 backdrop-blur-md">
      
      {/* 1. TOP LIVE DOCTOR STATUS & CLINIC HELPLINE STRIP */}
      <div
        className={`bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white text-[11px] py-1.5 px-3 sm:px-6 transition-all duration-300 border-b border-indigo-900/40 ${
          isScrolled ? "hidden" : "block"
        }`}
      >
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          
          {/* Live Availability Badge */}
          <div className="flex items-center gap-2 truncate">
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold shrink-0 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{isHi ? "डॉ. राशी ऑनलाइन उपलब्ध हैं" : "Dr. Rashi Online Now"}</span>
            </span>

            <span className="text-indigo-400/60 hidden sm:inline">•</span>

            <span className="text-indigo-200 hidden sm:inline truncate text-[11px]">
              {isHi
                ? "शास्त्रीय होम्योपैथी (BHMS) • 100% प्राकृतिक उपचार • ₹200 परामर्श शुल्क"
                : "Classical Homeopathy (BHMS) • 100% Gentle & Non-Toxic • ₹200 Consult Fee"}
            </span>
          </div>

          {/* Quick Helpline Actions */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0 text-indigo-200">
            <span className="hidden lg:flex items-center gap-1.5 text-[11px]">
              <FiClock className="text-indigo-400" />
              <span>{isHi ? "ओपीडी: 11AM–2PM | 5PM–8PM" : "OPD: 11AM–2PM | 5PM–8PM"}</span>
            </span>

            <a
              href={`tel:${DOCTOR_INFO?.phone || "+919560797333"}`}
              className="hidden md:flex items-center gap-1 font-semibold text-indigo-200 hover:text-white transition"
              title="Clinic Phone"
            >
              <FiPhoneCall className="text-indigo-400 text-xs" />
              <span>{DOCTOR_INFO?.phone || "+91 95607 97333"}</span>
            </a>

            <a
              href="https://wa.me/919560797333"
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

      {/* 2. MAIN FLOATING ISLAND NAVBAR */}
      <div className={`transition-all duration-300 ${isScrolled ? "py-1.5 sm:py-2" : "py-2 sm:py-2.5"}`}>
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6">
          <header
            className={`rounded-2xl transition-all duration-300 border flex items-center justify-between gap-2 xl:gap-3 px-3 sm:px-4 py-2 shadow-md ${
              isScrolled
                ? "bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl shadow-indigo-500/5 dark:shadow-black/40 border-gray-200/90 dark:border-slate-800/90"
                : "bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-gray-200/80 dark:border-slate-800"
            }`}
          >

            {/* A. Brand Logo */}
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
              <div className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 text-white shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-300 shrink-0 ring-2 ring-indigo-500/30">
                <img
                  src="/pwa-192x192.png?v=2"
                  alt="Dr. Rashi"
                  className="w-full h-full object-cover rounded-xl sm:rounded-2xl"
                />
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[7px] font-black text-white">
                  ✓
                </span>
              </div>

              <div className="flex flex-col text-left">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="font-extrabold text-gray-900 dark:text-white text-sm sm:text-base xl:text-lg leading-tight tracking-tight">
                    Dr. Rashi
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-[9px] font-extrabold uppercase tracking-wider border border-indigo-200/60 dark:border-indigo-800/60">
                    BHMS
                  </span>
                </div>
                <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium tracking-wide whitespace-nowrap">
                  {isDoc ? "Doctor Admin Suite" : (isHi ? "शास्त्रीय होम्योपैथी क्लिनिक" : "Homeopathic Tele-Clinic")}
                </span>
              </div>
            </Link>

            {/* B. Middle Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 min-w-0">
              {isDoc ? (
                /* DOCTOR (SUPER ADMIN) NAVIGATION */
                <>
                  <Link
                    to="/"
                    className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs xl:text-[13px] font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                      location.pathname === "/"
                        ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                        : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    {t("nav.home") || "Home"}
                  </Link>

                  <Link
                    to="/doctor/dashboard"
                    className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs xl:text-[13px] font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                      location.pathname === "/doctor/dashboard"
                        ? "text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/70 font-bold border border-purple-200/60 dark:border-purple-800/60"
                        : "text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50/50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <FaUserMd className="text-purple-600 dark:text-purple-400 text-xs shrink-0" />
                    <span>{t("nav.clinicControl") || "Clinic Control"}</span>
                  </Link>

                  <Link
                    to="/doctor/patients"
                    className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs xl:text-[13px] font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                      location.pathname === "/doctor/patients"
                        ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                        : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <FiUsers className="text-indigo-600 dark:text-indigo-400 text-xs shrink-0" />
                    <span>{t("nav.patientEMR") || "Patient EMR"}</span>
                  </Link>

                  <Link
                    to="/doctor/orders"
                    className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs xl:text-[13px] font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                      location.pathname === "/doctor/orders"
                        ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                        : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <FaPills className="text-indigo-600 dark:text-indigo-400 text-xs shrink-0" />
                    <span>{t("nav.dispensaryDispatch") || "Dispensary Dispatch"}</span>
                  </Link>
                </>
              ) : (
                /* PATIENT NAVIGATION */
                <>
                  <Link
                    to="/"
                    className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs xl:text-[13px] font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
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
                    className={`relative px-3 py-1.5 rounded-xl text-xs xl:text-[13px] font-bold transition-all duration-200 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 ${
                      location.pathname === "/appointment"
                        ? "bg-indigo-700 text-white shadow-indigo-500/30 ring-2 ring-indigo-400"
                        : "bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-indigo-500/25 hover:scale-[1.02] active:scale-[0.98]"
                    }`}
                  >
                    <FiCalendar className="text-xs sm:text-sm shrink-0" />
                    <span>{t("nav.bookConsult") || "Book Consult"}</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black shadow-sm">
                      ₹200
                    </span>
                    <span className="flex h-2 w-2 relative shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                  </Link>

                  <Link
                    to="/medicines"
                    className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs xl:text-[13px] font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                      location.pathname === "/medicines"
                        ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                        : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <FaPills className="text-indigo-600 dark:text-indigo-400 text-xs shrink-0" />
                    <span>{t("nav.dispensary") || "Dispensary"}</span>
                  </Link>

                  {/* Health Records Dropdown */}
                  <div className="relative shrink-0" ref={recordsRef}>
                    <button
                      onClick={() => setIsRecordsOpen(!isRecordsOpen)}
                      className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs xl:text-[13px] font-semibold transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                        isRecordsOpen ||
                        ["/patient/dashboard", "/patient/profile", "/my-appointments", "/orders"].includes(
                          location.pathname
                        )
                          ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 font-bold"
                          : "text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      <FiActivity className="text-indigo-600 dark:text-indigo-400 text-xs shrink-0" />
                      <span>{isHi ? "केयर रिकॉर्ड्स" : "Care Records"}</span>
                      <FiChevronDown
                        className={`text-xs transition-transform duration-200 shrink-0 ${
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

            {/* C. Right Controls & Spotlight Search */}
            <div className="hidden md:flex items-center space-x-1.5 xl:space-x-2 shrink-0">

              {/* Portal Overview Guide Trigger */}
              <button
                type="button"
                onClick={() => setIsOverviewOpen(true)}
                className="p-2 rounded-xl text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-800 transition shrink-0"
                title={isHi ? "पेशेंट व डॉक्टर पोर्टल ओवरव्यू" : "Portal Features Overview (Patient & Doctor)"}
                aria-label="Portal Features Overview"
              >
                <FiHelpCircle size={18} />
              </button>

              {/* Quick Spotlight Search Trigger */}
              <button
                onClick={() => setIsSearchOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gray-100/90 dark:bg-slate-800/90 hover:bg-gray-200/80 dark:hover:bg-slate-700/80 text-gray-600 dark:text-gray-300 text-xs font-medium transition border border-gray-200/70 dark:border-slate-700/70 shrink-0 whitespace-nowrap"
                title="Search treatments, concerns, and medicines (Ctrl+K)"
              >
                <FiSearch className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="hidden 2xl:inline">{isHi ? "खोजें" : "Search"}</span>
                <kbd className="hidden 2xl:inline-block px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-[10px] font-mono border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-gray-400">
                  ⌘K
                </kbd>
              </button>

              {/* Segmented Interactive Role Switcher Toggle */}
              <div
                onClick={() => switchRole(isDoc ? "patient" : "doctor")}
                title="Click to toggle between Doctor Admin and Patient mode"
                className="cursor-pointer p-0.5 rounded-full bg-gray-100 dark:bg-slate-950 border border-gray-200/90 dark:border-slate-800 flex items-center text-[11px] font-bold select-none shrink-0 whitespace-nowrap transition hover:border-indigo-300 dark:hover:border-slate-700"
              >
                <div
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all duration-200 ${
                    isDoc
                      ? "bg-purple-600 text-white shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                  }`}
                >
                  <FaUserMd className="text-[10px]" />
                  <span>{isHi ? "डॉ. राशी" : "Doctor"}</span>
                </div>

                <div
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all duration-200 ${
                    !isDoc
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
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
                <FiShoppingCart size={18} />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                    {cartCount}
                  </span>
                )}
              </button>

              {/* Theme Toggle Button */}
              <ThemeToggle />

              {/* Language Switcher Pill */}
              <div className="flex items-center gap-0.5 border border-gray-200 dark:border-slate-700 p-0.5 rounded-full text-xs font-semibold bg-gray-50/80 dark:bg-slate-950/80 shrink-0 whitespace-nowrap">
                <button
                  onClick={() => switchLanguage("en")}
                  className={`transition px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    i18n.language?.startsWith("en")
                      ? "text-indigo-600 dark:text-indigo-300 bg-white dark:bg-slate-800 shadow-sm"
                      : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  }`}
                >
                  EN
                </button>
                <button
                  onClick={() => switchLanguage("hi")}
                  className={`transition px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    i18n.language?.startsWith("hi")
                      ? "text-indigo-600 dark:text-indigo-300 bg-white dark:bg-slate-800 shadow-sm"
                      : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  }`}
                >
                  हिन्दी
                </button>
              </div>

              {/* Active User Avatar & Interactive Profile Dropdown */}
              <div className="relative shrink-0" ref={profileRef}>
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-2 pl-1 group shrink-0 focus:outline-none whitespace-nowrap"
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
                    <span className="text-xs font-bold text-gray-900 dark:text-white truncate max-w-[90px]">
                      {isDoc ? "Dr. Rashi" : user?.name || "Patient"}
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
                            {isDoc ? "Dr. Rashi Shrivastava" : user?.name || "Patient"}
                          </h4>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                            {isDoc ? "dr.rashi.homeopathy@gmail.com" : user?.email || "Patient Portal"}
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

                        <Link
                          to="/login"
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-semibold transition border-t border-gray-100 dark:border-slate-800 pt-2.5 mt-1"
                        >
                          <FiShield />
                          <span>{isHi ? "अकाउंट साइन इन / रजिस्टर" : "Account Sign In / Register"}</span>
                        </Link>
                      </div>

                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

            </div>

            {/* D. Mobile Controls (Guide, Search, Cart, Menu) */}
            <div className="flex items-center gap-1.5 lg:hidden">
              <button
                onClick={() => setIsOverviewOpen(true)}
                className="p-2 rounded-xl text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                aria-label="Portal Overview"
                title="Portal Features Overview"
              >
                <FiHelpCircle size={20} />
              </button>

              <button
                onClick={() => setIsSearchOpen(true)}
                className="p-2 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                aria-label="Search"
              >
                <FiSearch size={20} />
              </button>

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

          </header>
        </div>
      </div>

      {/* 3. QUICK SEARCH SPOTLIGHT MODAL (via Portal) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isSearchOpen && (
              <div className="fixed inset-0 z-[99999] flex items-start justify-center pt-16 sm:pt-24 px-4">
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsSearchOpen(false)}
                  className="fixed inset-0 bg-black/70 backdrop-blur-md"
                />

                {/* Search Dialog */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -20 }}
                  transition={{ duration: 0.18 }}
                  className="relative w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-2xl overflow-hidden z-10"
                >
                  {/* Search Input Box */}
                  <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
                    <FiSearch className="text-xl text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        isHi
                          ? "रोग या लक्षण खोजें (जैसे: एक्जिमा, बाल झड़ना, PCOD, एसिडिटी)..."
                          : "Search symptoms, treatments (e.g., Eczema, Hair fall, PCOD)..."
                      }
                      className="flex-1 bg-transparent border-none outline-none text-sm sm:text-base text-gray-900 dark:text-white placeholder-gray-400 font-medium"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery("")}
                        className="p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                      >
                        <FiX size={18} />
                      </button>
                    )}
                    <button
                      onClick={() => setIsSearchOpen(false)}
                      className="px-2 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 text-xs font-semibold text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                    >
                      ESC
                    </button>
                  </div>

                  {/* Results / Fast Shortcuts */}
                  <div className="max-h-80 overflow-y-auto p-4 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 px-2 block">
                      {searchQuery
                        ? isHi
                          ? `परिणाम (${searchResults.length})`
                          : `Matching Treatments (${searchResults.length})`
                        : isHi
                        ? "प्रमुख स्वास्थ्य श्रेणियाँ व त्वरित लिंक"
                        : "Popular Specialties & Quick Links"}
                    </span>

                    {/* Quick Consultation Highlight */}
                    <div
                      onClick={() => {
                        navigate("/appointment");
                        setIsSearchOpen(false);
                      }}
                      className="cursor-pointer p-3 rounded-2xl bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-between hover:scale-[1.01] transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-sm shadow">
                          <FiCalendar />
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-gray-950 dark:text-white">
                            {isHi ? "वीडियो परामर्श स्लॉट बुक करें" : "Book Live Video Consultation"}
                          </h4>
                          <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                            {isHi ? "कंसल्टेशन शुल्क: ₹200 केवल" : "Fee: Only ₹200 • Confirmed Slot"}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                        Book <FiArrowRight />
                      </span>
                    </div>

                    {/* Concern Cards List */}
                    {searchResults.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          navigate("/appointment");
                          setIsSearchOpen(false);
                        }}
                        className="cursor-pointer p-2.5 rounded-2xl hover:bg-gray-50 dark:hover:bg-slate-800/80 flex items-center justify-between transition group border border-transparent hover:border-gray-200/70 dark:hover:border-slate-700"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xl p-2 rounded-xl bg-gray-100 dark:bg-slate-800 group-hover:scale-110 transition">
                            {item.icon}
                          </span>
                          <div>
                            <h4 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                              {item.name}
                            </h4>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate max-w-xs sm:max-w-md">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                        <FiArrowRight className="text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition" />
                      </div>
                    ))}
                  </div>

                  {/* Spotlight Footer */}
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/50 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1.5">
                      <FaLeaf className="text-emerald-500" />
                      <span>{isHi ? "100% होम्योपैथिक संविधानिक उपचार" : "Constitutional Homeopathy"}</span>
                    </span>
                    <a
                      href="https://wa.me/919560797333"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                    >
                      <FaWhatsapp />
                      <span>WhatsApp Help</span>
                    </a>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* 4. MOBILE FULL SLIDE DRAWER (via Portal) */}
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
                  className="fixed inset-y-0 right-0 w-full max-w-xs sm:max-w-sm bg-white dark:bg-slate-900 shadow-2xl flex flex-col p-5 sm:p-6 space-y-5 text-gray-900 dark:text-white overflow-y-auto"
                >
                  {/* Top Bar inside Drawer */}
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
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
                            {isDoc ? "Dr. Rashi Shrivastava" : user?.name || "Patient"}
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
                        className="py-1 px-2.5 rounded-lg bg-indigo-600 text-white text-[11px] font-bold shadow-sm hover:bg-indigo-700 transition"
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
                        className="p-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between font-bold shadow-sm transition"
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
                      href="https://wa.me/919560797333"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center gap-1.5 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition hover:bg-emerald-100/60"
                    >
                      <FaWhatsapp className="text-sm text-emerald-600 dark:text-emerald-400" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={`tel:${DOCTOR_INFO?.phone || "+919560797333"}`}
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
                            ? "bg-indigo-600 text-white font-bold shadow-sm"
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
                            ? "bg-indigo-600 text-white font-bold shadow-sm"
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

      {/* 5. PORTAL FEATURES OVERVIEW MODAL */}
      <PortalOverviewModal isOpen={isOverviewOpen} onClose={handleCloseOverview} />
    </section>
  );
};

export default Header;
