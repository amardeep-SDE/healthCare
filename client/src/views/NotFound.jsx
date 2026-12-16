// src/views/NotFound.jsx
import React from "react";
import { Link } from "react-router-dom";
import { FiHome, FiCalendar, FiShoppingBag } from "react-icons/fi";
import { FaLeaf } from "react-icons/fa";

export const NotFound = () => {
  return (
    <section className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 text-center border border-gray-200 dark:border-slate-800 shadow-xl space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto text-3xl">
          <FaLeaf />
        </div>

        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold uppercase tracking-wider">
            404 • Page Not Found
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white">
            Oops! This clinic page doesn&apos;t exist.
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            The link may have moved or been mistyped. Jump back to Dr. Rashi&apos;s Clinic below.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md transition"
          >
            <FiHome /> Back to Home
          </Link>
          <Link
            to="/appointment"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-md transition"
          >
            <FiCalendar /> Book ₹200 Consult
          </Link>
          <Link
            to="/medicines"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold transition"
          >
            <FiShoppingBag /> Dispensary
          </Link>
        </div>
      </div>
    </section>
  );
};

export default NotFound;
