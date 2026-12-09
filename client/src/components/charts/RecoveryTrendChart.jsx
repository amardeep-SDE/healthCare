// src/components/charts/RecoveryTrendChart.jsx
import React, { useMemo, useState } from "react";
import { FiTrendingDown } from "react-icons/fi";

/**
 * Interactive SVG area/line chart tracking symptom severity drop from Week 1 to Today.
 * Dynamically reacts as the patient adjusts symptom severity sliders.
 */
export const RecoveryTrendChart = ({ symptomTracker = [] }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const pointsData = useMemo(() => {
    const count = symptomTracker.length || 1;
    const avgInitial =
      symptomTracker.reduce((sum, s) => sum + Number(s.initialSeverity || 8), 0) / count;
    const avgCurrent =
      symptomTracker.reduce((sum, s) => sum + Number(s.currentSeverity || 3), 0) / count;

    const step1 = Number(avgInitial.toFixed(1));
    const step2 = Number((avgInitial - (avgInitial - avgCurrent) * 0.32).toFixed(1));
    const step3 = Number((avgInitial - (avgInitial - avgCurrent) * 0.68).toFixed(1));
    const step4 = Number(avgCurrent.toFixed(1));

    return [
      { label: "Week 1 (Baseline)", value: step1 },
      { label: "Week 2", value: step2 },
      { label: "Week 3", value: step3 },
      { label: "Today (Live)", value: step4 },
    ];
  }, [symptomTracker]);

  const width = 560;
  const height = 180;
  const padX = 44;
  const padY = 22;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const coords = pointsData.map((pt, idx) => {
    const x = padX + (idx / (pointsData.length - 1)) * plotW;
    const y = padY + ((10 - pt.value) / 10) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

  const netDropPct =
    pointsData[0].value > 0
      ? Math.max(0, Math.round(((pointsData[0].value - pointsData[3].value) / pointsData[0].value) * 100))
      : 0;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <FiTrendingDown className="text-emerald-500" />
            <span>Symptom Severity Recovery Curve</span>
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Lower score = calmer symptoms (updates live as you move sliders below)
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold self-start sm:self-auto">
          {netDropPct}% Overall Relief
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[340px] h-44 sm:h-48 overflow-visible">
          <defs>
            <linearGradient id="recoveryAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines (Severity 0, 5, 10) */}
          {[10, 5, 0].map((val) => {
            const yPos = padY + ((10 - val) / 10) * plotH;
            return (
              <g key={val}>
                <line
                  x1={padX}
                  y1={yPos}
                  x2={width - padX}
                  y2={yPos}
                  stroke="currentColor"
                  className="text-gray-200 dark:text-gray-700"
                  strokeDasharray="4 4"
                />
                <text
                  x={padX - 10}
                  y={yPos + 4}
                  textAnchor="end"
                  className="fill-gray-400 text-[10px] font-semibold"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Area & Line */}
          <path d={areaPath} fill="url(#recoveryAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive Data Points */}
          {coords.map((pt, idx) => {
            const active = hoveredIdx === idx || idx === coords.length - 1;
            return (
              <g
                key={pt.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={active ? 7 : 5}
                  className="fill-white dark:fill-gray-900 stroke-emerald-500 transition-all"
                  strokeWidth="3"
                />
                <text
                  x={pt.x}
                  y={height - 4}
                  textAnchor="middle"
                  className="fill-gray-500 dark:fill-gray-400 text-[10px] font-semibold"
                >
                  {pt.label}
                </text>
                {active && (
                  <g transform={`translate(${pt.x}, ${Math.max(18, pt.y - 16)})`}>
                    <rect
                      x="-26"
                      y="-14"
                      width="52"
                      height="20"
                      rx="6"
                      className="fill-slate-900 dark:fill-indigo-600"
                    />
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      className="fill-white text-[10px] font-bold"
                    >
                      {pt.value} / 10
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default RecoveryTrendChart;
