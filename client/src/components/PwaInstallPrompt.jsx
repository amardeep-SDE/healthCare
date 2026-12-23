// src/components/PwaInstallPrompt.jsx
import React, { useEffect, useState } from "react";
import { FiDownload, FiSmartphone, FiX, FiShare } from "react-icons/fi";
import { useTranslation } from "react-i18next";

const DISMISS_KEY = "hp_pwa_prompt_dismissed";

export const PwaInstallPrompt = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith("hi");

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIosHint, setIsIosHint] = useState(false);
  const [isDismissed, setIsDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;

    if (isStandalone) return undefined;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|chrome/.test(ua);
    if (isIos && isSafari) {
      setIsIosHint(true);
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsIosHint(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage failures
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  if (isDismissed || (!deferredPrompt && !isIosHint)) {
    return null;
  }

  return (
    <div className="fixed bottom-[78px] sm:bottom-4 left-1/2 -translate-x-1/2 z-[45] w-[calc(100%-1.5rem)] max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-indigo-200 dark:border-indigo-800/80 shadow-2xl rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <img
          src="/pwa-192x192.png?v=2"
          alt="Dr. Rashi Clinic App"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow shrink-0 object-cover"
        />
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-gray-900 dark:text-white truncate flex items-center gap-1.5">
            <FiSmartphone className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>{isHi ? "Dr. Rashi Clinic App इंस्टॉल करें" : "Install Dr. Rashi Clinic App"}</span>
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
            {deferredPrompt
              ? isHi
                ? "बिना Play Store के सीधे होम स्क्रीन पर जोड़ें"
                : "Fast full-screen app on your home screen"
              : isHi
              ? "Safari Share बटन दबाएं → 'Add to Home Screen'"
              : "Tap Share below → 'Add to Home Screen'"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt ? (
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold shadow hover:scale-105 transition"
          >
            <FiDownload /> {isHi ? "इंस्टॉल" : "Install"}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
            <FiShare /> Share
          </span>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
        >
          <FiX size={15} />
        </button>
      </div>
    </div>
  );
};

export default PwaInstallPrompt;
