// src/components/AiClinicChatbot.jsx
import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { FiMessageCircle, FiX, FiSend, FiArrowRight, FiRefreshCw } from "react-icons/fi";
import { FaLeaf, FaRobot } from "react-icons/fa";
import { api } from "../services/api";

const renderFormattedText = (text) => {
  return String(text || "")
    .split("\n")
    .map((line, lineIdx) => {
      const segments = line.split(/(\*\*.*?\*\*|`.*?`)/g);
      return (
        <span key={lineIdx} className="block leading-relaxed">
          {segments.map((seg, segIdx) => {
            if (seg.startsWith("**") && seg.endsWith("**")) {
              return (
                <strong key={segIdx} className="font-bold">
                  {seg.slice(2, -2)}
                </strong>
              );
            }
            if (seg.startsWith("`") && seg.endsWith("`")) {
              return (
                <code
                  key={segIdx}
                  className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[11px]"
                >
                  {seg.slice(1, -1)}
                </code>
              );
            }
            return <React.Fragment key={segIdx}>{seg}</React.Fragment>;
          })}
        </span>
      );
    });
};

export const AiClinicChatbot = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith("hi");

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [activeProvider, setActiveProvider] = useState("clinic-assistant");
  const bottomRef = useRef(null);

  const initialGreeting = isHi
    ? "नमस्ते! मैं **डॉ. राशी केयर AI** हूँ 🌿\nआप मुझसे लक्षण, ₹200 परामर्श शुल्क, कूपन (`CARE50`) या दवा ऑर्डर के बारे में पूछ सकते हैं।"
    : "Namaste! I'm **Rashi Care AI** 🌿\nAsk me about symptoms, ₹200 video consults, promo codes (`CARE50`), or dispensary orders.";

  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: initialGreeting,
      action: { label: isHi ? "₹200 परामर्श बुक करें" : "Book ₹200 Consult", route: "/appointment" },
    },
  ]);

  const quickPrompts = isHi
    ? ["₹200 शुल्क और कूपन?", "एक्जिमा / त्वचा उपचार", "बाल झड़ने का इलाज", "क्लिनिक का समय"]
    : ["₹200 Fee & Coupons?", "Skin / Eczema Care", "Hair Fall Help", "Clinic Timings"];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, isOpen]);

  const sendMessage = async (textOverride = null) => {
    const query = String(textOverride ?? input).trim();
    if (!query || isTyping) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", text: query };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (textOverride === null) setInput("");
    setIsTyping(true);

    try {
      const result = await api.askClinicAi({
        message: query,
        history: nextHistory.filter((m) => m.id !== "welcome"),
        language: i18n.language || "en",
      });

      if (result.provider) {
        setActiveProvider(result.provider);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: result.reply,
          action: result.action || null,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const resetChat = () => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        text: initialGreeting,
        action: { label: isHi ? "₹200 परामर्श बुक करें" : "Book ₹200 Consult", route: "/appointment" },
      },
    ]);
  };

  return (
    <>
      {/* Floating Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-20 right-4 sm:right-5 z-[55] w-[92vw] sm:w-[375px] max-h-[74vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-indigo-100 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-600 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
                  <FaRobot className="text-lg text-emerald-300" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-sm font-extrabold truncate">Rashi Care AI</h4>
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-300/40 text-[9px] font-bold text-emerald-200 uppercase">
                      {activeProvider === "gemini" ? "Gemini AI" : "Online"}
                    </span>
                  </div>
                  <p className="text-[11px] text-indigo-100 truncate">
                    {isHi ? "24x7 होम्योपैथिक सहायक" : "24/7 Homeopathy Care Assistant"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={resetChat}
                  className="p-1.5 rounded-xl hover:bg-white/15 transition"
                  title="Reset Chat"
                >
                  <FiRefreshCw size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-white/15 transition"
                  title="Close Assistant"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/60">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"} space-y-1.5`}
                  >
                    <div
                      className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-[13px] shadow-sm ${
                        isUser
                          ? "bg-indigo-600 text-white rounded-br-sm"
                          : "bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-100 border border-gray-200/80 dark:border-slate-700 rounded-bl-sm space-y-1"
                      }`}
                    >
                      {renderFormattedText(msg.text)}

                      {!isUser && msg.action && (
                        <button
                          type="button"
                          onClick={() => {
                            navigate(msg.action.route);
                            setIsOpen(false);
                          }}
                          className="mt-2 w-full py-1.5 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] flex items-center justify-center gap-1 transition border border-indigo-200/70 dark:border-indigo-800/70"
                        >
                          <span>{msg.action.label}</span>
                          <FiArrowRight />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs text-gray-500 dark:text-gray-400 animate-pulse">
                    Thinking...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 py-2 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1.5 overflow-x-auto">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold whitespace-nowrap border border-indigo-200/60 dark:border-indigo-800/60 transition"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isHi ? "अपना सवाल पूछें..." : "Ask a health or booking question..."}
                className="flex-1 px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition disabled:opacity-50"
                aria-label="Send message"
              >
                <FiSend size={15} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-xs sm:text-sm font-bold shadow-xl shadow-indigo-600/30 transition hover:scale-105 active:scale-95"
        aria-label="Open Rashi Care AI Assistant"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
        </span>
        {isOpen ? <FiX size={18} /> : <FaLeaf className="text-emerald-300" />}
        <span>{isOpen ? (isHi ? "बंद करें" : "Close") : isHi ? "केयर AI से पूछें" : "Care AI"}</span>
      </button>
    </>
  );
};

export default AiClinicChatbot;
