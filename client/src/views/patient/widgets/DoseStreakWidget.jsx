// src/views/patient/widgets/DoseStreakWidget.jsx
import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { FiCheckCircle, FiCircle, FiClock, FiShield, FiCalendar } from "react-icons/fi";
import { FaFire, FaPills } from "react-icons/fa";
import toast from "react-hot-toast";

const STORAGE_KEY = "hp_dose_tracker_v2";

const getTodayKey = () => new Date().toISOString().split("T")[0];

const PRECAUTIONS = [
  "Keep 30 min gap before/after food",
  "Avoid raw onion, garlic & strong coffee",
  "Do not touch globules with bare hands",
];

/**
 * Interactive daily remedy checklist, homeopathy precaution guard, and streak counter.
 */
export const DoseStreakWidget = ({ medicines = [] }) => {
  const todayKey = getTodayKey();

  const dailyDoses = useMemo(() => {
    if (!Array.isArray(medicines) || medicines.length === 0) {
      return [];
    }

    const slots = ["Morning (Empty Stomach)", "Afternoon", "Night (Before Sleep)"];
    const times = ["08:00 AM", "01:30 PM", "09:30 PM"];
    return medicines.slice(0, 3).map((med, idx) => ({
      id: `rx-${idx}-${med.name}`,
      slot: slots[idx] || "Daily Dose",
      time: times[idx] || "Daily",
      remedy: `${med.name} ${med.potency || ""}`.trim(),
    }));
  }, [medicines]);

  const [trackerState, setTrackerState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && saved.date === todayKey) {
        return saved;
      }
      return {
        date: todayKey,
        completedIds: [],
        baseStreak: saved?.baseStreak || 0,
        rewardedToday: false,
      };
    } catch {
      return { date: todayKey, completedIds: [], baseStreak: 0, rewardedToday: false };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trackerState));
    } catch {
      // Ignore storage quota errors
    }
  }, [trackerState]);

  const completedCount = dailyDoses.filter((d) => trackerState.completedIds.includes(d.id)).length;
  const allCompleted = dailyDoses.length > 0 && completedCount === dailyDoses.length;
  const currentStreak = trackerState.baseStreak + (allCompleted ? 1 : 0);
  const progressPct =
    dailyDoses.length > 0 ? Math.round((completedCount / dailyDoses.length) * 100) : 0;

  const toggleDose = (doseId) => {
    setTrackerState((prev) => {
      const exists = prev.completedIds.includes(doseId);
      const nextCompleted = exists
        ? prev.completedIds.filter((id) => id !== doseId)
        : [...prev.completedIds, doseId];

      const justFinishedAll =
        !exists && nextCompleted.length === dailyDoses.length && !prev.rewardedToday;

      if (justFinishedAll) {
        toast.success(`All doses taken today! ${prev.baseStreak + 1}-Day Streak unlocked!`, {
          icon: "🔥",
        });
      }

      return {
        ...prev,
        completedIds: nextCompleted,
        rewardedToday: prev.rewardedToday || justFinishedAll,
      };
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-indigo-100 dark:border-gray-700 shadow-sm space-y-5">
      {/* Header + Streak Pill */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
            <FaPills className="text-indigo-600 dark:text-indigo-400" />
            <span>Daily Dose Tracker</span>
          </h3>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
            Tap each dose once taken today
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-extrabold shrink-0">
          <FaFire className="text-orange-500" />
          <span>{currentStreak}-Day Streak</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="flex justify-between text-xs font-semibold mb-1.5">
          <span className="text-gray-600 dark:text-gray-300">
            Today&apos;s Adherence ({completedCount}/{dailyDoses.length})
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-bold">{progressPct}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Dose Checklist */}
      <div className="space-y-2.5">
        {dailyDoses.length === 0 ? (
          <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-700/40 border border-dashed border-gray-200 dark:border-gray-600 text-center space-y-1">
            <p className="text-xs font-bold text-gray-700 dark:text-gray-200">
              No active prescription doses yet
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Your daily dose checklist activates automatically once Dr. Rashi issues your digital Rx.
            </p>
          </div>
        ) : (
          dailyDoses.map((dose) => {
            const done = trackerState.completedIds.includes(dose.id);
            return (
              <button
                key={dose.id}
                type="button"
                onClick={() => toggleDose(dose.id)}
                className={`w-full text-left p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                  done
                    ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60"
                    : "bg-gray-50/80 dark:bg-gray-700/40 border-gray-200/80 dark:border-gray-600 hover:border-indigo-400"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-lg shrink-0">
                    {done ? (
                      <FiCheckCircle className="text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <FiCircle className="text-gray-400" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`block text-xs font-bold truncate ${
                        done ? "line-through text-gray-500 dark:text-gray-400" : "text-gray-900 dark:text-white"
                      }`}
                    >
                      {dose.remedy}
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                      <FiClock className="text-[10px]" /> {dose.slot} • {dose.time}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    done
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                      : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300"
                  }`}
                >
                  {done ? "Taken" : "Mark"}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Precaution Guard */}
      <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-1.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
          <FiShield /> Homeopathy Precaution Rules
        </span>
        <ul className="space-y-1 text-[11px] text-gray-600 dark:text-gray-300">
          {PRECAUTIONS.map((rule) => (
            <li key={rule}>• {rule}</li>
          ))}
        </ul>
      </div>

      {/* 7-Day Free Follow-Up Nudge */}
      <div className="pt-2 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between gap-2 text-xs">
        <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
          <FiCalendar className="text-emerald-500" />
          Free follow-up window active
        </span>
        <Link
          to="/appointment"
          className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline shrink-0"
        >
          Book Slot →
        </Link>
      </div>
    </div>
  );
};

export default DoseStreakWidget;
