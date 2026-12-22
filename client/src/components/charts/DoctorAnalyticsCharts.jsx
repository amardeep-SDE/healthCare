// src/components/charts/DoctorAnalyticsCharts.jsx
import React, { useMemo, useState } from "react";
import { FiBarChart2, FiPieChart } from "react-icons/fi";
import { formatCurrency } from "../../utils/formatters";

const DAY_FORMATTER = new Intl.DateTimeFormat("en-US", { weekday: "short" });

const toLocalIsoDate = (dateInput) => {
  if (!dateInput) return null;
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Clinic revenue & booking breakdown charts rendered on the Doctor Admin Dashboard.
 */
export const DoctorAnalyticsCharts = ({ appointments = [] }) => {
  const [activeBarIdx, setActiveBarIdx] = useState(6);

  const weeklyStats = useMemo(() => {
    const today = new Date();
    const bucketMap = new Map();
    const days = [];

    for (let offset = -6; offset <= 0; offset += 1) {
      const d = new Date(today);
      d.setDate(today.getDate() + offset);
      const iso = toLocalIsoDate(d);
      const entry = {
        iso,
        day: offset === 0 ? "Today" : DAY_FORMATTER.format(d),
        consults: 0,
        revenue: 0,
      };
      bucketMap.set(iso, entry);
      days.push(entry);
    }

    for (const app of appointments) {
      const key = toLocalIsoDate(app.date || app.createdAt);
      if (key && bucketMap.has(key)) {
        const bucket = bucketMap.get(key);
        bucket.consults += 1;
        bucket.revenue += Number(app.fee || 200);
      }
    }

    const maxConsults = Math.max(...days.map((b) => b.consults), 1);
    return { bars: days, maxConsults };
  }, [appointments]);

  const breakdown = useMemo(() => {
    const total = appointments.length || 1;
    const online = appointments.filter((a) => a.mode?.includes("Online")).length;
    const clinic = Math.max(0, total - online);
    const onlinePct = Math.round((online / total) * 100);
    const clinicPct = 100 - onlinePct;

    const concernCounts = {};
    for (const app of appointments) {
      const key = app.concern || "General Consultation";
      concernCounts[key] = (concernCounts[key] || 0) + 1;
    }

    const topConcerns = Object.entries(concernCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count]) => ({
        name,
        count,
        pct: Math.round((count / total) * 100),
      }));

    return { onlinePct, clinicPct, online, clinic, topConcerns };
  }, [appointments]);

  const selectedDay = weeklyStats.bars[activeBarIdx] || weeklyStats.bars[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: 7-Day Consultations & Revenue Bar Chart */}
      <div className="lg:col-span-7 bg-white dark:bg-gray-800 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col justify-between space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <FiBarChart2 className="text-indigo-600 dark:text-indigo-400" />
              <span>Weekly Consults & Revenue</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Hover or tap any day bar to inspect bookings & earnings
            </p>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800 text-xs font-bold text-indigo-700 dark:text-indigo-300 self-start sm:self-auto">
            {selectedDay.day}: {selectedDay.consults} Consults • {formatCurrency(selectedDay.revenue)}
          </div>
        </div>

        {/* Bars */}
        <div className="h-44 flex items-end justify-between gap-2 sm:gap-3 pt-4 px-1 border-b border-gray-100 dark:border-gray-700 pb-3">
          {weeklyStats.bars.map((bar, idx) => {
            const heightPct = Math.max(14, Math.round((bar.consults / weeklyStats.maxConsults) * 100));
            const isSelected = idx === activeBarIdx;
            return (
              <button
                key={bar.day}
                type="button"
                onMouseEnter={() => setActiveBarIdx(idx)}
                onClick={() => setActiveBarIdx(idx)}
                className="flex-1 h-full flex flex-col items-center justify-end gap-2 group focus:outline-none"
              >
                <span
                  className={`text-[10px] font-bold transition ${
                    isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-gray-400"
                  }`}
                >
                  {bar.consults}
                </span>
                <div className="w-full max-w-[38px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-xl transition-all duration-300 ${
                      isSelected
                        ? "bg-gradient-to-t from-indigo-600 to-purple-500 shadow-lg shadow-indigo-500/25"
                        : "bg-indigo-100 dark:bg-gray-700 group-hover:bg-indigo-300 dark:group-hover:bg-indigo-800"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] font-semibold ${
                    isSelected ? "text-gray-900 dark:text-white font-bold" : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {bar.day}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Mode Split & Top Clinical Concerns */}
      <div className="lg:col-span-5 bg-white dark:bg-gray-800 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-gray-700 shadow-sm space-y-5">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            <FiPieChart className="text-purple-600 dark:text-purple-400" />
            <span>Channel & Case Mix</span>
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Live distribution across current appointment queue
          </p>
        </div>

        {/* Online vs In-Clinic Split Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-indigo-600 dark:text-indigo-400">
              Online Video ({breakdown.onlinePct}%)
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">
              In-Clinic ({breakdown.clinicPct}%)
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-emerald-500/80 overflow-hidden flex">
            <div
              className="h-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${breakdown.onlinePct}%` }}
            />
          </div>
        </div>

        {/* Top Concerns Progress Bars */}
        <div className="space-y-3 pt-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 block">
            Top Clinical Cases
          </span>
          {breakdown.topConcerns.map((c) => (
            <div key={c.name} className="space-y-1 text-xs">
              <div className="flex justify-between font-semibold text-gray-700 dark:text-gray-200">
                <span className="truncate pr-2">{c.name}</span>
                <span className="text-gray-500 dark:text-gray-400 shrink-0">
                  {c.count} ({c.pct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                  style={{ width: `${Math.max(10, c.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DoctorAnalyticsCharts;
