// src/views/Benefits.jsx
import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiCalendar,
  FiTruck,
  FiArrowRight,
} from "react-icons/fi";
import { FaUserMd } from "react-icons/fa";

const getTreatmentSteps = (isHi) => [
  {
    step: "01",
    title: isHi ? "अपॉइंटमेंट बुकिंग एवं डिजिटल रिपोर्ट" : "Book & Digital Intake",
    desc: isHi
      ? "ऑनलाइन वीडियो स्लॉट या क्लिनिक विज़िट चुनें। अपने मौजूदा ब्लड टेस्ट, पुरानी पर्चियां या त्वचा की तस्वीरें हमारे एन्क्रिप्टेड पोर्टल पर अपलोड करें।"
      : "Choose an online video slot or physical visit. Upload your existing blood tests, prescription slips, or skin photos via our encrypted health locker.",
    icon: <FiCalendar className="text-indigo-600 dark:text-indigo-400" />,
  },
  {
    step: "02",
    title: isHi ? "30 मिनट का गहन केस मूल्यांकन" : "30-Min In-Depth Diagnosis",
    desc: isHi
      ? "डॉ. राशी आपके शारीरिक लक्षण, थर्मल संवेदनशीलता (ठंड/गर्मी), स्वभाव और तनाव का विश्लेषण करके सटीक सिमिलिमम का चुनाव करती हैं।"
      : "Dr. Rashi analyzes your constitutional traits, thermal preference (chilly/hot), food cravings, and psychological stressors to find the simillimum.",
    icon: <FaUserMd className="text-purple-600 dark:text-purple-400" />,
  },
  {
    step: "03",
    title: isHi ? "दवा डिस्पैच एवं लाइव ट्रैकिंग" : "Dispensary Dispatch & Live Tracking",
    desc: isHi
      ? "प्रामाणिक होम्योपैथिक दवाएं ब्लू डार्ट कूरियर ट्रैकिंग के साथ सीधे आपके पते पर भेजी जाती हैं। पेशेंट पोर्टल में अपनी रिकवरी दर्ज करें।"
      : "Original homeopathic medicated globules shipped to your address with BlueDart tracking. Log your daily symptom recovery (1-10) in the Patient Portal.",
    icon: <FiTruck className="text-emerald-600 dark:text-emerald-400" />,
  },
];

const Benefits = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith("hi");
  const treatmentSteps = getTreatmentSteps(isHi);

  return (
    <section
      id="benefits"
      className="py-20 md:py-28 px-4 sm:px-8 md:px-16 lg:px-24 bg-gradient-to-b from-white via-indigo-50/20 to-white dark:from-slate-950 dark:via-slate-900/40 dark:to-slate-950 transition-colors duration-300 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto relative z-10 space-y-14">

        {/* How It Works: 3-Step Journey */}
        <div>
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <span className="px-3.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              {isHi ? "उपचार का रोडमैप" : "The Healing Roadmap"}
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight">
              {isHi ? "आपका परामर्श एवं " : "How Your Consultation & "}
              <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                {isHi ? "रिकवरी प्रक्रिया" : "Recovery Works"}
              </span>
            </h2>
            <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">
              {isHi
                ? "प्राचीन क्लासिकल होम्योपैथी की गहराई और आधुनिक डिजिटल तकनीक का एक पारदर्शी व विश्वसनीय संगम।"
                : "A transparent, supportive healthcare journey combining ancient homeopathic depth with modern digital ease."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {treatmentSteps.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.15 }}
                className="relative rounded-3xl bg-white dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700/80 p-8 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-3xl font-black text-indigo-600/30 dark:text-indigo-400/30 font-mono">
                      {step.step}
                    </span>
                    <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-slate-900 text-2xl shadow-inner">
                      {step.icon}
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2.5">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-700/50 flex items-center text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  <span>{isHi ? `चरण ${idx + 1} / 3` : `Step ${idx + 1} of 3`}</span>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              to="/appointment"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-xl shadow-indigo-500/20 transition hover:scale-105"
            >
              {isHi ? "अपना परामर्श बुक करें (₹200)" : "Book Your Consultation (₹200)"} <FiArrowRight />
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
};

export default Benefits;
