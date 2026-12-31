// src/views/ContactBanner.jsx
import React from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiPhoneCall,
  FiMail,
  FiMapPin,
  FiClock,
  FiCalendar,
  FiSend,
  FiCheckCircle,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { FieldError } from "../components/common/FieldError";
import { PhoneField } from "../components/common/PhoneField";
import { api } from "../services/api";
import {
  FIELD_LIMITS,
  VALIDATION_ERRORS,
  formatPhoneE164Like,
  getNameRules,
} from "../utils/formValidation";
import toast from "react-hot-toast";

const Contact = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith("hi");

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onTouched",
    defaultValues: { name: "", phone: "", message: "" },
  });

  const onSubmit = async (values) => {
    try {
      await api.submitInquiry({
        type: "callback",
        name: values.name.trim(),
        phone: formatPhoneE164Like(values.phone),
        message: values.message?.trim() || "",
      });
      toast.success(
        isHi
          ? "धन्यवाद! डॉ. राशी का क्लिनिक रिसेप्शन आपसे शीघ्र संपर्क करेगा।"
          : "Thank you! Dr. Rashi's clinic reception will contact you shortly."
      );
      reset();
    } catch (err) {
      toast.error(err?.message || "Unable to submit callback request.");
    }
  };

  return (
    <section
      id="contact"
      className="py-20 md:py-28 px-4 sm:px-8 md:px-16 lg:px-24 bg-gradient-to-b from-white via-indigo-50/40 to-slate-100 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950 transition-colors duration-300 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <span className="px-3.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-bold text-indigo-700 dark:text-indigo-300">
            {isHi ? "क्लिनिक संपर्क एवं सहायता" : "Clinic Connect & Assistance"}
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            {isHi ? "हमारे क्लिनिक पर आएं या " : "Visit Our Clinic or "}
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              {isHi ? "घर बैठे ऑनलाइन परामर्श लें" : "Consult from Anywhere"}
            </span>
          </h2>
          <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">
            {isHi
              ? "अपॉइंटमेंट पूछताछ, दवा खुराक मार्गदर्शन, या मेडिकल रिपोर्ट समीक्षा के लिए सीधे संपर्क करें।"
              : "Reach out directly for appointment inquiries, follow-up dosage guidance, or medical report reviews."}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          
          {/* Left Column: Direct Clinic Cards & Map (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            
            {/* Quick Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Phone / WhatsApp */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-800/80 border border-gray-200/80 dark:border-slate-700 shadow-sm space-y-3">
                <div className="p-3 w-fit rounded-2xl bg-indigo-50 dark:bg-slate-900 text-indigo-600 dark:text-indigo-400">
                  <FiPhoneCall size={22} />
                </div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  {isHi ? "रिसेप्शन पर कॉल करें" : "Book Your Appointment"}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {isHi ? "ओपीडी: सुबह 11:00 - 2:00 | शाम 5:00 - 8:00" : "OPD: 11:00 AM - 2:00 PM | 5:00 PM - 8:00 PM"}
                </p>
                <a
                  href="tel:+919560797333"
                  className="block text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  +91 95607 97333
                </a>
              </div>

              {/* Direct WhatsApp */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-800/80 border border-gray-200/80 dark:border-slate-700 shadow-sm space-y-3">
                <div className="p-3 w-fit rounded-2xl bg-emerald-50 dark:bg-slate-900 text-emerald-600 dark:text-emerald-400">
                  <FaWhatsapp size={22} />
                </div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  {isHi ? "इंस्टेंट व्हाट्सएप" : "Instant WhatsApp"}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {isHi ? "केस संबंधी प्रश्न एवं दवा रीफिल" : "Case queries & prescription refills"}
                </p>
                <a
                  href="https://wa.me/919560797333?text=Hello%20Dr.%20Rashi,%20I%20would%20like%20to%20inquire%20about%20a%20homeopathy%20consultation."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  {isHi ? "व्हाट्सएप पर चैट करें →" : "Chat on WhatsApp →"}
                </a>
              </div>

              {/* Physical Clinic Address */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-800/80 border border-gray-200/80 dark:border-slate-700 shadow-sm space-y-3 sm:col-span-2">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shrink-0">
                    <FiMapPin size={22} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                      {isHi ? "क्लिनिक का पता" : "Clinic Address"}
                    </h4>
                    <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mt-1">
                      {isHi
                        ? "डॉ. राशि श्रीवास्तव (BHMS) • गोलपार्क, मीरापुर, प्रयागराज (उत्तर प्रदेश)"
                        : "Dr. Rashi Srivastava (BHMS) • Golpark, Meerapur, Prayagraj"}
                    </p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                      {isHi
                        ? "सौम्य उपचार • बेहतर स्वास्थ्य (Gentle Healing - Better Health)"
                        : "Gentle Healing - Better Health • OPD: 11:00 AM – 2:00 PM | 5:00 PM – 8:00 PM"}
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* Embedded Location Map */}
            <div className="w-full h-56 rounded-3xl overflow-hidden border border-gray-200/80 dark:border-slate-700 shadow-md">
              <iframe
                title="clinic-location"
                src="https://maps.google.com/maps?q=Golpark%2C%20Meerapur%2C%20Prayagraj&t=&z=15&ie=UTF8&iwloc=&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

          </div>

          {/* Right Column: Callback Request Form & Instant Consultation Card (5 Cols) */}
          <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-800/90 border border-gray-200/80 dark:border-slate-700 p-8 shadow-xl flex flex-col justify-between space-y-6">
            
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                <FiCalendar /> {isHi ? "निःशुल्क कॉलबैक का अनुरोध करें" : "Request Free Callback"}
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {isHi ? "बुकिंग से पहले कोई प्रश्न है?" : "Have Questions Before Booking?"}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                {isHi
                  ? "नीचे अपना विवरण दर्ज करें, हमारे क्लिनिक का रिसेप्शन 2 कार्य घंटों के भीतर आपको कॉल करके उपचार की अवधि और स्लॉट की जानकारी देगा।"
                  : "Leave your details below and our clinic reception will call you back within 2 business hours to explain treatment duration and slot availability."}
              </p>
            </div>

            <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  {isHi ? "पूरा नाम *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.NAME_MAX}
                  placeholder={isHi ? "पूरा नाम दर्ज करें" : "Enter your full name"}
                  {...register("name", getNameRules(isHi ? "कृपया अपना पूरा नाम दर्ज करें" : undefined))}
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    errors.name ? "border-rose-400" : "border-gray-300 dark:border-slate-700"
                  } bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition`}
                />
                <FieldError message={errors.name?.message} />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  {isHi ? "फ़ोन नंबर *" : "Phone Number *"}
                </label>
                <PhoneField name="phone" control={control} error={errors.phone?.message} />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  {isHi ? "स्वास्थ्य समस्या / मुख्य लक्षण (वैकल्पिक)" : "Health Concern / Symptoms (Optional)"}
                </label>
                <textarea
                  rows="3"
                  maxLength={FIELD_LIMITS.NOTES_MAX}
                  placeholder={
                    isHi
                      ? "अपनी त्वचा, बाल, पाचन या अन्य स्वास्थ्य समस्या का संक्षेप में वर्णन करें..."
                      : "Briefly describe your skin, gastric, or hair concerns..."
                  }
                  {...register("message", {
                    maxLength: {
                      value: FIELD_LIMITS.NOTES_MAX,
                      message: VALIDATION_ERRORS.NOTES_MAX,
                    },
                  })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition"
                />
                <FieldError message={errors.message?.message} />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition hover:scale-[1.01] disabled:opacity-50"
              >
                <FiSend />{" "}
                {isSubmitting
                  ? isHi
                    ? "भेजा जा रहा है..."
                    : "Sending..."
                  : isHi
                    ? "कॉलबैक का अनुरोध भेजें"
                    : "Request Callback"}
              </button>
            </form>

            {/* Direct Booking Highlight Link */}
            <div className="pt-4 border-t border-gray-100 dark:border-slate-700/60 text-center">
              <span className="text-xs text-gray-500 dark:text-gray-400 block mb-2">
                {isHi ? "क्या आप सीधे डॉ. राशी से परामर्श लेना चाहते हैं?" : "Ready to consult Dr. Rashi directly?"}
              </span>
              <Link
                to="/appointment"
                className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {isHi
                  ? "कन्फ़र्म परामर्श स्लॉट बुक करें (₹200) →"
                  : "Book Confirmed Consultation Slot (₹200) →"}
              </Link>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};

export default Contact;
