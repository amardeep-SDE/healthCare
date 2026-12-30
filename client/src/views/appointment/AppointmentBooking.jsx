// src/views/appointment/AppointmentBooking.jsx
import React, { useState, useMemo, useCallback, useEffect, memo } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiCalendar,
  FiClock,
  FiUser,
  FiPhone,
  FiMail,
  FiCheckCircle,
  FiVideo,
  FiMapPin,
  FiShield,
  FiArrowRight,
  FiArrowLeft,
  FiDownload,
  FiAlertTriangle,
} from "react-icons/fi";
import { FaUserMd, FaHospitalUser, FaQrcode } from "react-icons/fa";
import { DOCTOR_INFO, HEALTH_CONCERNS } from "../../data/homeopathyData";
import { useBookAppointmentMutation } from "../../hooks/useAppointmentsQuery";
import { useAuthStore } from "../../store/useAuthStore";
import { api } from "../../services/api";
import { formatCurrency } from "../../utils/formatters";
import { initiateRazorpayPayment } from "../../utils/razorpayCheckout";
import { downloadPaymentReceipt } from "../../utils/receiptDownload";
import { CouponBox } from "../../components/common/CouponBox";
import { FieldError } from "../../components/common/FieldError";
import toast from "react-hot-toast";

// Memoized Slot Button to prevent re-rendering all buttons on single slot click
const SlotButton = memo(({ time, selected, disabled, onSelect }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={() => !disabled && onSelect(time)}
    className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium border transition-all duration-200 ${
      disabled
        ? "bg-gray-100 dark:bg-gray-900 text-gray-400 dark:text-gray-600 border-gray-200 dark:border-gray-800 cursor-not-allowed line-through"
        : selected
        ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20 scale-[1.02]"
        : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30"
    }`}
  >
    {disabled ? `${time} (Booked)` : time}
  </button>
));
SlotButton.displayName = "SlotButton";

export const AppointmentBooking = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith("hi");
  const prefillState = location.state || {};
  const { user, isDoctor, logout } = useAuthStore();
  const isDoc = isDoctor();
  const isPatientUser = Boolean(user && user.role !== "doctor");
  const bookMutation = useBookAppointmentMutation();

  const [step, setStep] = useState(1);
  const [mode, setMode] = useState("Online Video"); // "Online Video" | "In-Clinic Visit"
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 1);
    return today.toISOString().split("T")[0];
  });
  const [selectedSlot, setSelectedSlot] = useState("11:00 AM");
  const [bookedSlots, setBookedSlots] = useState([]);
  const [selectedConcern, setSelectedConcern] = useState(
    prefillState.concern || "Skin & Eczema"
  );

  // Form State (never prefill Doctor's own admin profile)
  const [patientDetails, setPatientDetails] = useState({
    name: isPatientUser ? user?.name || "" : "",
    phone: isPatientUser ? user?.phone || "" : "",
    email: isPatientUser ? user?.email || "" : "",
    age: isPatientUser && user?.age ? String(user.age) : "",
    gender: isPatientUser ? user?.gender || "Female" : "Female",
    symptoms: prefillState.symptoms || "",
    duration: prefillState.duration || "",
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    mode: "onTouched",
    defaultValues: patientDetails,
  });

  const [paymentMethod, setPaymentMethod] = useState("upi"); // "upi" | "card"
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const netConsultationFee = appliedCoupon
    ? Math.max(1, DOCTOR_INFO.consultationFee - appliedCoupon.discount)
    : DOCTOR_INFO.consultationFee;
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // Generate next 7 days for booking tab - Memoized
  const availableDates = useMemo(() => {
    const dates = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push({
        fullDate: d.toISOString().split("T")[0],
        dayName: d.toLocaleDateString("en-IN", { weekday: "short" }),
        dayNumber: d.getDate(),
        month: d.toLocaleDateString("en-IN", { month: "short" }),
      });
    }
    return dates;
  }, []);

  const morningSlots = useMemo(
    () => ["11:00 AM", "11:45 AM", "12:30 PM", "01:15 PM"],
    []
  );

  const eveningSlots = useMemo(
    () => ["05:00 PM", "05:45 PM", "06:30 PM", "07:15 PM"],
    []
  );

  // Load real booked slots for selectedDate to prevent double-booking
  useEffect(() => {
    let active = true;
    api.fetchBookedSlots(selectedDate).then((taken) => {
      if (!active) return;
      setBookedSlots(taken);
      if (taken.includes(selectedSlot)) {
        const allSlots = [...morningSlots, ...eveningSlots];
        const firstFree = allSlots.find((s) => !taken.includes(s));
        if (firstFree) setSelectedSlot(firstFree);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedDate, morningSlots, eveningSlots, selectedSlot]);

  // Callbacks
  const handleSlotSelect = useCallback((time) => {
    setSelectedSlot(time);
  }, []);

  const onStep2Submit = (values) => {
    setPatientDetails((prev) => ({
      ...prev,
      ...values,
      name: values.name.trim(),
      phone: values.phone.trim(),
    }));
    setStep(3);
  };

  const handleFinalBooking = async () => {
    if (isDoc) {
      toast.error("Doctor Admin account cannot book a consultation with yourself.");
      return;
    }
    if (bookedSlots.includes(selectedSlot)) {
      toast.error("Selected slot was just booked. Please pick another time slot.");
      setStep(1);
      return;
    }
    setIsProcessingPayment(true);
    try {
      const paymentResult = await initiateRazorpayPayment({
        amount: DOCTOR_INFO.consultationFee,
        couponCode: appliedCoupon?.code || null,
        description: `${mode} Consultation with ${DOCTOR_INFO.name}`,
        receipt: `consult_${Date.now()}`,
        prefill: {
          name: patientDetails.name,
          email: patientDetails.email,
          contact: patientDetails.phone,
        },
        notes: {
          purpose: "consultation",
          date: selectedDate,
          timeSlot: selectedSlot,
          concern: selectedConcern,
        },
      });

      if (paymentResult.status === "cancelled") {
        toast("Payment cancelled. Please complete payment to confirm your slot.", { icon: "ℹ️" });
        return;
      }

      if (paymentResult.status === "failed") {
        toast.error(paymentResult.message || "Payment failed. Please try again.");
        return;
      }

      if (paymentResult.status === "demo_fallback") {
        toast("Demo mode: Razorpay keys not configured on server, confirming test booking.", {
          icon: "🧪",
        });
      }

      const payload = {
        patientName: patientDetails.name,
        patientPhone: patientDetails.phone,
        patientEmail: patientDetails.email,
        patientAge: Number(patientDetails.age) || 26,
        patientGender: patientDetails.gender,
        date: selectedDate,
        timeSlot: selectedSlot,
        mode: mode,
        concern: selectedConcern,
        symptoms: patientDetails.symptoms,
        fee: netConsultationFee,
        couponCode: appliedCoupon?.code || null,
        discountAmount: appliedCoupon?.discount || 0,
        paymentMethod:
          paymentResult.status === "paid"
            ? "Razorpay (Verified)"
            : paymentMethod === "upi"
            ? "UPI (Instant)"
            : "Credit/Debit Card",
        ...(paymentResult.status === "paid"
          ? {
              razorpayOrderId: paymentResult.razorpayOrderId,
              razorpayPaymentId: paymentResult.razorpayPaymentId,
              razorpaySignature: paymentResult.razorpaySignature,
            }
          : {}),
      };

      const result = await bookMutation.mutateAsync(payload);
      setConfirmedBooking(result);
      setIsConfirmed(true);
    } catch (err) {
      toast.error(err?.message || "Unable to complete booking");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/60 via-white to-indigo-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Doctor Header Banner */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-100 dark:border-gray-700 mb-8 flex flex-col sm:flex-row items-center gap-6">
          <img
            src={DOCTOR_INFO.avatar}
            alt={DOCTOR_INFO.name}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shadow-lg border-2 border-indigo-500"
          />
          <div className="flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mb-2">
              <FiShield className="text-sm" /> Verified BHMS Consultant • Reg: {DOCTOR_INFO.regNo}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
              {DOCTOR_INFO.name}
            </h1>
            <p className="text-sm text-indigo-600 dark:text-indigo-400 font-medium">
              {DOCTOR_INFO.qualification} • {DOCTOR_INFO.experience}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xl">
              📍 {DOCTOR_INFO.clinicName}, {DOCTOR_INFO.clinicAddress}
            </p>
          </div>
          <div className="text-center sm:text-right bg-indigo-50 dark:bg-gray-700/50 p-4 rounded-2xl border border-indigo-100 dark:border-gray-600">
            <span className="text-xs text-gray-500 dark:text-gray-400 block">
              {isHi ? "परामर्श शुल्क" : "Consultation Fee"}
            </span>
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {formatCurrency(DOCTOR_INFO.consultationFee)}
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 block mt-0.5">
              {isHi ? "✓ 7 दिनों में मुफ्त फॉलो-अप" : "✓ Free Follow-up in 7 days"}
            </span>
          </div>
        </div>

        {/* Wizard Steps Progress */}
        {!isConfirmed && (
          <div className="mb-8">
            <div className="flex items-center justify-between max-w-xl mx-auto relative">
              <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200 dark:bg-gray-700 -translate-y-1/2 -z-0" />
              <div
                className="absolute top-1/2 left-0 h-1 bg-indigo-600 -translate-y-1/2 transition-all duration-300 -z-0"
                style={{ width: `${((step - 1) / 2) * 100}%` }}
              />

              {[
                { s: 1, label: isHi ? "माध्यम व समय" : "Mode & Time" },
                { s: 2, label: isHi ? "मरीज़ विवरण" : "Patient Case" },
                { s: 3, label: isHi ? "भुगतान व पुष्टि" : "Payment & Confirm" },
              ].map(({ s, label }) => (
                <div key={s} className="relative z-10 flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                      step >= s
                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 scale-105"
                        : "bg-white dark:bg-gray-800 text-gray-500 border-2 border-gray-300 dark:border-gray-700"
                    }`}
                  >
                    {step > s ? "✓" : s}
                  </div>
                  <span className="text-xs font-semibold mt-2 text-gray-700 dark:text-gray-300 hidden sm:block">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Confirmation Screen or Doctor Self-Booking Guard */}
        {isDoc ? (
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 sm:p-10 shadow-xl border border-amber-200 dark:border-amber-800 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center text-3xl mx-auto">
              <FiAlertTriangle />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white">
              {isHi
                ? "डॉक्टर एडमिन मोड में स्वयं की अपॉइंटमेंट बुक नहीं की जा सकती"
                : "Doctor Admin Cannot Book a Self-Consultation"}
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 max-w-lg mx-auto">
              {isHi
                ? "आप अभी डॉ. राशी श्रीवास्तव (Doctor Admin) के रूप में लॉगिन हैं। नई बुकिंग टेस्ट करने या करने के लिए Patient मोड में स्विच करें।"
                : "You are currently signed in as Dr. Rashi Shrivastava (Doctor Admin). To book or test an appointment as a patient, switch to Patient mode first."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-600/30 transition hover:scale-105"
              >
                {isHi ? "Patient अकाउंट से लॉगिन करें" : "Sign In with Patient Account"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/doctor/dashboard")}
                className="px-6 py-3 rounded-full border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 text-xs sm:text-sm font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              >
                {isHi ? "Clinic Control पर वापस जाएं" : "Back to Clinic Control"}
              </button>
            </div>
          </div>
        ) : isConfirmed ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-3xl p-8 sm:p-12 shadow-2xl border border-emerald-100 dark:border-emerald-900 text-center"
          >
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner">
              <FiCheckCircle />
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
              Payment & Slot Confirmed
            </span>
            <h2 className="text-3xl font-black text-gray-900 dark:text-white mt-3">
              Consultation Booked Successfully!
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mt-2 max-w-md mx-auto text-sm">
              Booking confirmation and doctor appointment slip have been sent to{" "}
              <strong className="text-gray-900 dark:text-white">{patientDetails.phone}</strong>.
            </p>

            <div className="bg-indigo-50/70 dark:bg-gray-700/50 rounded-2xl p-6 max-w-md mx-auto mt-6 text-left border border-indigo-100 dark:border-gray-600 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Booking ID:</span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {confirmedBooking?.id || "DRR-8419"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Date & Slot:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {selectedDate} • {selectedSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Mode:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">{mode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Patient:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {patientDetails.name} ({patientDetails.gender}, {patientDetails.age} yrs)
                </span>
              </div>
              <div className="flex justify-between border-t border-indigo-200 dark:border-gray-600 pt-2">
                <span className="text-gray-500 dark:text-gray-400">Consultation Fee Paid:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(confirmedBooking?.fee ?? netConsultationFee)} (Receipt Generated)
                </span>
              </div>
              {confirmedBooking?.razorpayPaymentId && (
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Payment Ref:</span>
                  <span className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">
                    {confirmedBooking.razorpayPaymentId}
                  </span>
                </div>
              )}
            </div>

            {mode.includes("Online") && (
              <div className="mt-6 p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 max-w-md mx-auto text-left flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                    <FiVideo className="text-indigo-600 text-sm" /> Tele-Consultation Room Ready
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    Dr. Rashi will be available in the in-app room at your slot.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      confirmedBooking?.id ? `/consultation/${confirmedBooking.id}` : "/my-appointments"
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow transition hover:scale-105 whitespace-nowrap"
                >
                  Enter Room
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  downloadPaymentReceipt(
                    confirmedBooking || {
                      id: "DRR-RECEIPT",
                      patientName: patientDetails.name,
                      concern: selectedConcern,
                      date: selectedDate,
                      timeSlot: selectedSlot,
                      mode,
                      fee: DOCTOR_INFO.consultationFee,
                    },
                    "appointment"
                  )
                }
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-lg shadow-emerald-600/30 transition"
              >
                <FiDownload /> Download Receipt PDF
              </button>
              <button
                onClick={() => navigate("/my-appointments")}
                className="px-6 py-3 rounded-full bg-indigo-600 text-white font-semibold shadow-lg shadow-indigo-600/30 hover:bg-indigo-700 transition"
              >
                View in My Appointments
              </button>
              <button
                onClick={() => navigate("/patient/dashboard")}
                className="px-6 py-3 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
              >
                Go to Health Dashboard
              </button>
            </div>
          </motion.div>
        ) : (
          /* Multi-step Form Card */
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="bg-white dark:bg-gray-800 rounded-3xl p-6 sm:p-10 shadow-2xl border border-gray-100 dark:border-gray-700"
          >
            {/* Step 1: Mode & Time */}
            {step === 1 && (
              <div className="space-y-8">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                    Step 1: Choose Consultation Mode
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Select how you would like to consult with Dr. Rashi.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div
                    onClick={() => setMode("Online Video")}
                    className={`cursor-pointer p-5 rounded-2xl border-2 transition-all duration-200 flex items-start gap-4 ${
                      mode === "Online Video"
                        ? "border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-md"
                        : "border-gray-200 dark:border-gray-700 hover:border-indigo-300"
                    }`}
                  >
                    <div className="p-3 bg-indigo-600 text-white rounded-xl text-xl">
                      <FiVideo />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">Online Video Consult</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        High-quality video call via Google Meet. Perfect for outstation patients.
                      </p>
                      <span className="inline-block mt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(DOCTOR_INFO.consultationFee)}
                      </span>
                    </div>
                  </div>

                  <div
                    onClick={() => setMode("In-Clinic Visit")}
                    className={`cursor-pointer p-5 rounded-2xl border-2 transition-all duration-200 flex items-start gap-4 ${
                      mode === "In-Clinic Visit"
                        ? "border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-md"
                        : "border-gray-200 dark:border-gray-700 hover:border-indigo-300"
                    }`}
                  >
                    <div className="p-3 bg-emerald-600 text-white rounded-xl text-xl">
                      <FaHospitalUser />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">In-Clinic Physical Visit</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Visit Dr. Rashi's clinic directly. Priority queue with pre-booked slot.
                      </p>
                      <span className="inline-block mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(DOCTOR_INFO.consultationFee)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Date Selection */}
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <FiCalendar className="text-indigo-600" /> Select Appointment Date
                  </h3>
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none sm:grid sm:grid-cols-7">
                    {availableDates.map((item) => {
                      const isSelected = selectedDate === item.fullDate;
                      return (
                        <button
                          key={item.fullDate}
                          type="button"
                          onClick={() => setSelectedDate(item.fullDate)}
                          className={`p-3 min-w-[70px] sm:min-w-0 flex-shrink-0 sm:flex-shrink rounded-2xl text-center border transition-all ${
                            isSelected
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-500/20 scale-105"
                              : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-indigo-400"
                          }`}
                        >
                          <span className="block text-[11px] uppercase tracking-wider font-semibold opacity-80">
                            {item.dayName}
                          </span>
                          <span className="block text-lg font-black my-0.5">{item.dayNumber}</span>
                          <span className="block text-[10px] opacity-75">{item.month}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slots Selection */}
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <FiClock className="text-indigo-600" /> Select Available Time Slot
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 block mb-2">
                        ☀️ Morning Consultations
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {morningSlots.map((time) => (
                          <SlotButton
                            key={time}
                            time={time}
                            selected={selectedSlot === time}
                            disabled={bookedSlots.includes(time)}
                            onSelect={handleSlotSelect}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 block mb-2">
                        🌙 Evening Consultations
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {eveningSlots.map((time) => (
                          <SlotButton
                            key={time}
                            time={time}
                            selected={selectedSlot === time}
                            disabled={bookedSlots.includes(time)}
                            onSelect={handleSlotSelect}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-700">
                  <button
                    type="button"
                    disabled={bookedSlots.includes(selectedSlot)}
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/30 transition hover:scale-105 disabled:opacity-50"
                  >
                    Next: Patient Details <FiArrowRight />
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Patient Case Details */}
            {step === 2 && (
              <form noValidate onSubmit={handleSubmit(onStep2Submit)} className="space-y-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                    Step 2: Patient Health Intake
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Homeopathy analyzes the individual as a whole. Please share your symptoms.
                  </p>
                </div>

                {/* Primary Concern Picker */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-2">
                    Primary Health Concern
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {HEALTH_CONCERNS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedConcern(c.name)}
                        className={`p-3 rounded-xl border text-left transition ${
                          selectedConcern === c.name
                            ? "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-900 dark:text-indigo-200"
                            : "border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-indigo-300"
                        }`}
                      >
                        <span className="text-lg block mb-1">{c.icon}</span>
                        <span className="text-xs font-bold block">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Form Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Full Name *
                    </label>
                    <div className="relative">
                      <FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Enter patient's full name"
                        {...register("name", {
                          required: "Patient full name is required.",
                          validate: (v) => v.trim().length >= 2 || "Enter at least 2 characters.",
                        })}
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                          errors.name ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                        } bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none`}
                      />
                    </div>
                    <FieldError message={errors.name?.message} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      WhatsApp Phone Number *
                    </label>
                    <div className="relative">
                      <FiPhone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="tel"
                        placeholder="+91 98XXXXXXXX"
                        {...register("phone", {
                          required: "WhatsApp phone number is required.",
                          validate: (v) =>
                            v.replace(/[^\d]/g, "").length >= 10 ||
                            "Enter a valid 10-digit WhatsApp phone number.",
                        })}
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                          errors.phone ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                        } bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none`}
                      />
                    </div>
                    <FieldError message={errors.phone?.message} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Age & Gender
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min="1"
                        max="120"
                        placeholder="Age"
                        {...register("age", {
                          validate: (v) => {
                            if (v === "" || v === null || v === undefined) return true;
                            const num = Number(v);
                            return (
                              (Number.isFinite(num) && num >= 1 && num <= 120) ||
                              "Age must be between 1 and 120"
                            );
                          },
                        })}
                        className={`w-full px-3 py-2.5 rounded-xl border ${
                          errors.age ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                        } bg-white dark:bg-gray-900 text-sm dark:text-white outline-none`}
                      />
                      <select
                        {...register("gender")}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm dark:text-white outline-none"
                      >
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <FieldError message={errors.age?.message} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      How long have you had this issue?
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 2 months, 1 year"
                      {...register("duration")}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Describe your chief complaints & symptoms
                  </label>
                  <textarea
                    rows={3}
                    {...register("symptoms")}
                    placeholder="Describe sensations, what makes it better or worse, previous treatments taken..."
                    className="w-full p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-gray-300 dark:border-gray-600 font-semibold text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    <FiArrowLeft /> Back
                  </button>
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/30 transition hover:scale-105"
                  >
                    Next: Payment & Review <FiArrowRight />
                  </button>
                </div>
              </form>
            )}

            {/* Step 3: Payment & Summary */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                    Step 3: Consultation Summary & Instant Payment
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Confirm your slot and complete payment to finalize your booking with Dr. Rashi.
                  </p>
                </div>

                {/* Booking Recap Card */}
                <div className="bg-indigo-50/50 dark:bg-gray-700/40 rounded-2xl p-5 border border-indigo-100 dark:border-gray-600 grid sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-gray-500 dark:text-gray-400 block">Consultation:</span>
                    <span className="font-bold text-gray-900 dark:text-white text-base">
                      {mode} with Dr. Rashi Shrivastava
                    </span>
                    <span className="text-xs text-indigo-600 dark:text-indigo-400 block mt-1">
                      📅 {selectedDate} at {selectedSlot}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500 dark:text-gray-400 block">Patient Name:</span>
                    <span className="font-bold text-gray-900 dark:text-white text-base">
                      {patientDetails.name}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 block mt-1">
                      Concern: {selectedConcern} ({patientDetails.duration})
                    </span>
                  </div>
                </div>

                {/* Payment Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-3">
                    Select Payment Method
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      onClick={() => setPaymentMethod("upi")}
                      className={`cursor-pointer p-4 rounded-xl border-2 flex items-center gap-3 transition ${
                        paymentMethod === "upi"
                          ? "border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20"
                          : "border-gray-200 dark:border-gray-700"
                      }`}
                    >
                      <FaQrcode className="text-2xl text-indigo-600" />
                      <div>
                        <span className="font-bold text-sm block text-gray-900 dark:text-white">
                          UPI (GPay / PhonePe / Paytm / QR)
                        </span>
                        <span className="text-xs text-gray-500">Fast & Zero processing fee</span>
                      </div>
                    </div>

                    <div
                      onClick={() => setPaymentMethod("card")}
                      className={`cursor-pointer p-4 rounded-xl border-2 flex items-center gap-3 transition ${
                        paymentMethod === "card"
                          ? "border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20"
                          : "border-gray-200 dark:border-gray-700"
                      }`}
                    >
                      <FiShield className="text-2xl text-indigo-600" />
                      <div>
                        <span className="font-bold text-sm block text-gray-900 dark:text-white">
                          Credit / Debit Card / NetBanking
                        </span>
                        <span className="text-xs text-gray-500">All major Indian banks supported</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Promo Coupon Box */}
                <CouponBox
                  subtotal={DOCTOR_INFO.consultationFee}
                  appliedCoupon={appliedCoupon}
                  onApply={setAppliedCoupon}
                  onRemove={() => setAppliedCoupon(null)}
                />

                {/* Price Breakdown */}
                <div className="border-t border-b border-gray-100 dark:border-gray-700 py-4 space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600 dark:text-gray-300">
                    <span>Doctor Consultation Fee:</span>
                    <span>{formatCurrency(DOCTOR_INFO.consultationFee)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-300">
                    <span>Digital Prescription & Case Filing:</span>
                    <span className="text-emerald-600 font-semibold">FREE (₹0)</span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                      <span>Promo Discount ({appliedCoupon.code}):</span>
                      <span>-{formatCurrency(appliedCoupon.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-black text-gray-900 dark:text-white pt-2 border-t border-gray-100 dark:border-gray-700">
                    <span>Total Payable:</span>
                    <span className="text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(netConsultationFee)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-gray-300 dark:border-gray-600 font-semibold text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    <FiArrowLeft /> Back
                  </button>

                  <button
                    type="button"
                    onClick={handleFinalBooking}
                    disabled={isProcessingPayment || bookMutation.isPending}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-9 py-4 rounded-full bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-700 hover:to-indigo-700 text-white font-bold text-base shadow-xl shadow-indigo-600/30 transition hover:scale-105 active:scale-95 disabled:opacity-50"
                  >
                    {isProcessingPayment || bookMutation.isPending
                      ? "Processing Payment..."
                      : `Pay ${formatCurrency(netConsultationFee)} & Confirm`}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AppointmentBooking;

