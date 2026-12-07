// src/components/common/CouponBox.jsx
import React, { useState } from "react";
import { FiTag, FiCheckCircle, FiX } from "react-icons/fi";
import { api } from "../../services/api";
import toast from "react-hot-toast";

const QUICK_CODES = ["CARE50", "FIRST20", "RASHI25"];

/**
 * Reusable promo code input & quick-apply bar for consultation booking and dispensary cart.
 */
export const CouponBox = ({ subtotal, appliedCoupon, onApply, onRemove, compact = false }) => {
  const [codeInput, setCodeInput] = useState("");
  const [isApplying, setIsApplying] = useState(false);

  const handleApply = async (targetCode) => {
    const clean = String(targetCode || codeInput).trim().toUpperCase();
    if (!clean) {
      toast.error("Please enter a promo code");
      return;
    }

    setIsApplying(true);
    try {
      const result = await api.validateCoupon({ code: clean, amount: subtotal });
      if (!result.valid) {
        toast.error(result.message || "Invalid coupon code");
        return;
      }
      onApply(result);
      setCodeInput("");
      toast.success(result.message || `${clean} applied!`, { icon: "🎟️" });
    } finally {
      setIsApplying(false);
    }
  };

  if (appliedCoupon) {
    return (
      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <FiCheckCircle className="text-emerald-600 dark:text-emerald-400 shrink-0 text-sm" />
          <div className="min-w-0">
            <span className="font-extrabold text-emerald-800 dark:text-emerald-300">
              {appliedCoupon.code} Applied
            </span>
            <span className="text-emerald-700 dark:text-emerald-400 block text-[11px] truncate">
              Saving ₹{appliedCoupon.discount} on this order
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition shrink-0"
          title="Remove Coupon"
        >
          <FiX />
        </button>
      </div>
    );
  }

  return (
    <div className={`${compact ? "space-y-2" : "space-y-2.5 p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-900/50 border border-gray-200/80 dark:border-gray-700"}`}>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <FiTag className="absolute left-3 top-1/2 -translate-y-1/2 text-indigo-500 text-xs" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Promo code (e.g. CARE50)"
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <button
          type="button"
          onClick={() => handleApply(codeInput)}
          disabled={isApplying}
          className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition disabled:opacity-50 shrink-0"
        >
          {isApplying ? "..." : "Apply"}
        </button>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
        <span className="text-gray-400 font-semibold">Try:</span>
        {QUICK_CODES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => handleApply(c)}
            className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70 font-mono font-bold hover:bg-indigo-100 transition"
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
};

export default CouponBox;
