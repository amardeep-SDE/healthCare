// src/views/SymptomChecker.jsx
import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiActivity,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
  FiShield,
} from "react-icons/fi";
import { FaLeaf, FaUserMd } from "react-icons/fa";
import { HEALTH_CONCERNS, DOCTOR_INFO } from "../data/homeopathyData";

const DURATION_OPTIONS = [
  { id: "acute", labelEn: "Under 1 Month", labelHi: "1 महीने से कम", weeksBoost: 0, matchScore: 96 },
  { id: "subacute", labelEn: "1 – 6 Months", labelHi: "1 – 6 महीने", weeksBoost: 2, matchScore: 93 },
  { id: "chronic", labelEn: "6+ Months (Chronic)", labelHi: "6+ महीने (पुराना)", weeksBoost: 4, matchScore: 90 },
];

const SEVERITY_TRIGGERS = [
  { id: "stress", labelEn: "Stress / Poor Sleep", labelHi: "तनाव / कम नींद" },
  { id: "weather", labelEn: "Weather / Humidity", labelHi: "मौसम / नमी बदलाव" },
  { id: "diet", labelEn: "Spicy / Sour Foods", labelHi: "मसालेदार / खट्टा भोजन" },
  { id: "steroids", labelEn: "Stopped Creams / Steroids", labelHi: "स्टेरॉयड क्रीम के बाद" },
];

const CARE_PLANS = {
  skin: {
    baseWeeks: 4,
    approach: "Constitutional Internal Drops + Non-Steroidal Calendula Care",
    remedyFocus: "Graphites / Sulphur / Mezereum (case-dependent)",
    tip: "Avoid harsh soaps and sudden steroid withdrawal; focus on gut-skin root balance.",
  },
  hair: {
    baseWeeks: 6,
    approach: "Follicle Root Stimulation + Scalp Microbiome Balancing",
    remedyFocus: "Thuja / Phosphorus / Acid Phos (constitutional)",
    tip: "Track iron/thyroid levels alongside micro-potencies to arrest shedding early.",
  },
  women: {
    baseWeeks: 8,
    approach: "Hormonal Axis Regulation without Synthetic Hormones",
    remedyFocus: "Pulsatilla / Sepia / Calcarea Carb (constitutional)",
    tip: "Sleep cycle, insulin sensitivity, and emotional stressors guide exact potency selection.",
  },
  digest: {
    baseWeeks: 3,
    approach: "Mucosal Healing + Gut Motility Normalization",
    remedyFocus: "Nux Vomica / Lycopodium / Carbo Veg (case-dependent)",
    tip: "Avoid raw onions, raw garlic, and strong coffee right before/after doses.",
  },
  migraine: {
    baseWeeks: 4,
    approach: "Vascular & Nerve Sensitivity Desensitization",
    remedyFocus: "Belladonna / Sanguinaria / Iris Versicolor",
    tip: "Identify thermal/light triggers so Dr. Rashi can match the exact simillimum.",
  },
  immunity: {
    baseWeeks: 4,
    approach: "Gentle Sweet-Globule Immunity Building for Kids & Adults",
    remedyFocus: "Baryta Carb / Calcarea Phos / Arsenicum Album",
    tip: "Reduces recurrent antibiotic dependence by strengthening baseline respiratory defense.",
  },
  joints: {
    baseWeeks: 6,
    approach: "Anti-Inflammatory Deep Tissue & Nerve Relief",
    remedyFocus: "Rhus Tox / Bryonia / Ruta Graveolens",
    tip: "Note whether pain feels better with warmth, rest, or gentle movement.",
  },
  other: {
    baseWeeks: 4,
    approach: "1-on-1 Constitutional Case Evaluation (30 Mins)",
    remedyFocus: "Individualized Classical Simillimum",
    tip: "Bring any recent lab reports or prescriptions to your video consultation.",
  },
};

export const SymptomChecker = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith("hi");

  const [selectedConcernId, setSelectedConcernId] = useState("skin");
  const [selectedDurationId, setSelectedDurationId] = useState("subacute");
  const [selectedTriggers, setSelectedTriggers] = useState(["stress"]);
  const [showEstimate, setShowEstimate] = useState(false);

  const selectedConcern = useMemo(
    () => HEALTH_CONCERNS.find((c) => c.id === selectedConcernId) || HEALTH_CONCERNS[0],
    [selectedConcernId]
  );

  const selectedDuration = useMemo(
    () => DURATION_OPTIONS.find((d) => d.id === selectedDurationId) || DURATION_OPTIONS[1],
    [selectedDurationId]
  );

  const careEstimate = useMemo(() => {
    const plan = CARE_PLANS[selectedConcern.id] || CARE_PLANS.other;
    const minWeeks = plan.baseWeeks + selectedDuration.weeksBoost;
    const maxWeeks = minWeeks + 3;
    const triggerLabels = SEVERITY_TRIGGERS.filter((t) => selectedTriggers.includes(t.id)).map((t) =>
      isHi ? t.labelHi : t.labelEn
    );

    return {
      ...plan,
      timeline: `${minWeeks}–${maxWeeks} ${isHi ? "सप्ताह" : "Weeks"}`,
      matchScore: selectedDuration.matchScore,
      triggerText: triggerLabels.join(", "),
    };
  }, [selectedConcern.id, selectedDuration, selectedTriggers, isHi]);

  const toggleTrigger = (triggerId) => {
    setSelectedTriggers((prev) =>
      prev.includes(triggerId) ? prev.filter((id) => id !== triggerId) : [...prev, triggerId]
    );
  };

  const handleProceedToBooking = () => {
    const durationLabel = isHi ? selectedDuration.labelHi : selectedDuration.labelEn;
    const triggerNote = careEstimate.triggerText ? ` Triggers: ${careEstimate.triggerText}.` : "";

    navigate("/appointment", {
      state: {
        fromEstimator: true,
        concern: selectedConcern.name,
        duration: durationLabel,
        symptoms: `Primary concern: ${selectedConcern.name} (${selectedConcern.desc}). Duration: ${durationLabel}.${triggerNote}`,
      },
    });
  };

  const handleReset = () => {
    setSelectedConcernId("skin");
    setSelectedDurationId("subacute");
    setSelectedTriggers(["stress"]);
    setShowEstimate(false);
  };

  return (
    <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-indigo-50/40 via-white to-slate-50/70 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-y border-indigo-100/60 dark:border-slate-800/70">
      <div className="max-w-6xl mx-auto">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200/70 dark:border-indigo-800/70 mb-3">
            <FiActivity />
            {isHi ? "इंटरैक्टिव केयर एस्टिमेटर (30 सेकंड)" : "Interactive Care Estimator (30 Sec)"}
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-gray-900 dark:text-white tracking-tight">
            {isHi ? "अपनी समस्या के लिए सही होम्योपैथिक प्लान जानें" : "Check Your Homeopathic Recovery Plan"}
          </h2>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-2">
            {isHi
              ? "अपना लक्षण और अवधि चुनें — तुरंत अनुमानित रिकवरी समय पाएं और 1 क्लिक में बुकिंग करें।"
              : "Pick your primary concern, duration, and triggers to get an instant care estimate and pre-fill your consultation."}
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-200/80 dark:border-slate-800 p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left Controls */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Health Concern */}
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-2.5">
                {isHi ? "1. मुख्य समस्या चुनें" : "1. Select Primary Health Concern"}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {HEALTH_CONCERNS.map((item) => {
                  const active = item.id === selectedConcernId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedConcernId(item.id);
                        setShowEstimate(true);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all duration-200 flex flex-col gap-1 ${
                        active
                          ? "border-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/60 shadow-sm ring-1 ring-indigo-500"
                          : "border-gray-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40"
                      }`}
                    >
                      <span className="text-lg">{item.icon}</span>
                      <span className="text-xs font-bold text-gray-900 dark:text-white leading-snug">
                        {item.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Duration */}
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-2.5">
                {isHi ? "2. समस्या कितने समय से है?" : "2. How Long Have You Had This?"}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DURATION_OPTIONS.map((dur) => {
                  const active = dur.id === selectedDurationId;
                  return (
                    <button
                      key={dur.id}
                      type="button"
                      onClick={() => {
                        setSelectedDurationId(dur.id);
                        setShowEstimate(true);
                      }}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                        active
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20"
                          : "bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-slate-700 hover:border-indigo-400"
                      }`}
                    >
                      <FiClock className="shrink-0" />
                      <span>{isHi ? dur.labelHi : dur.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Common Triggers */}
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-2.5">
                {isHi ? "3. क्या लक्षणों को बढ़ाता है? (वैकल्पिक)" : "3. Known Triggers (Optional)"}
              </span>
              <div className="flex flex-wrap gap-2">
                {SEVERITY_TRIGGERS.map((trg) => {
                  const active = selectedTriggers.includes(trg.id);
                  return (
                    <button
                      key={trg.id}
                      type="button"
                      onClick={() => {
                        toggleTrigger(trg.id);
                        setShowEstimate(true);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                        active
                          ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                          : "bg-gray-50 dark:bg-slate-800/70 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400 hover:border-gray-300"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {isHi ? trg.labelHi : trg.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live Care Estimate Summary */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 border border-indigo-800/60 shadow-lg relative overflow-hidden">
            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 rounded-full">
                  <FaLeaf /> {careEstimate.matchScore}% Constitutional Fit
                </span>

                {showEstimate && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs text-indigo-300 hover:text-white flex items-center gap-1 transition"
                    title="Reset estimator"
                  >
                    <FiRefreshCw className="text-[11px]" /> Reset
                  </button>
                )}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${selectedConcernId}-${selectedDurationId}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-3"
                >
                  <div>
                    <p className="text-xs text-indigo-300">
                      {isHi ? "चयनित श्रेणी" : "Selected Assessment"}
                    </p>
                    <h3 className="text-xl font-extrabold flex items-center gap-2 mt-0.5">
                      <span>{selectedConcern.icon}</span>
                      <span>{selectedConcern.name}</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="p-3 rounded-xl bg-white/10 border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-indigo-200 block">
                        {isHi ? "अनुमानित राहत" : "Est. Recovery"}
                      </span>
                      <span className="text-sm sm:text-base font-black text-emerald-300">
                        {careEstimate.timeline}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-white/10 border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-indigo-200 block">
                        {isHi ? "परामर्श शुल्क" : "Consult Fee"}
                      </span>
                      <span className="text-sm sm:text-base font-black text-white">
                        ₹{DOCTOR_INFO.consultationFee}{" "}
                        <span className="text-[10px] font-medium text-emerald-300">+ Free Follow-up</span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-indigo-100 bg-black/25 p-3.5 rounded-xl border border-white/10">
                    <p>
                      <strong className="text-white">Approach:</strong> {careEstimate.approach}
                    </p>
                    <p>
                      <strong className="text-white">Remedy Focus:</strong> {careEstimate.remedyFocus}
                    </p>
                    <p className="text-emerald-200 flex items-start gap-1.5 pt-1">
                      <FiCheckCircle className="shrink-0 mt-0.5 text-emerald-400" />
                      <span>{careEstimate.tip}</span>
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-5 pt-4 border-t border-white/10 space-y-2.5 relative z-10">
              <button
                type="button"
                onClick={handleProceedToBooking}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition hover:scale-[1.01] active:scale-[0.99]"
              >
                <span>
                  {isHi
                    ? `₹${DOCTOR_INFO.consultationFee} में परामर्श बुक करें`
                    : `Book ₹${DOCTOR_INFO.consultationFee} Consult with This Summary`}
                </span>
                <FiArrowRight />
              </button>

              <p className="text-[11px] text-indigo-300 flex items-center justify-center gap-1.5">
                <FaUserMd className="text-emerald-400" />
                <span>Reviewed personally by {DOCTOR_INFO.name} (BHMS)</span>
                <FiShield className="text-emerald-400" />
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SymptomChecker;
