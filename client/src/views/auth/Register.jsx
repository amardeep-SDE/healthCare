// src/views/auth/Register.jsx
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import {
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiMail,
  FiSmartphone,
  FiUserPlus,
} from "react-icons/fi";
import { FaFacebookF, FaGoogle } from "react-icons/fa";
import { useAuthStore } from "../../store/useAuthStore";
import { api } from "../../services/api";
import {
  confirmFirebasePhoneOtp,
  isFirebaseConfigured,
  resetFirebaseRecaptcha,
  sendFirebasePhoneOtp,
  signInWithFacebook,
  signInWithGoogle,
} from "../../services/firebase";
import { FieldError } from "../../components/common/FieldError";
import { PhoneField } from "../../components/common/PhoneField";
import {
  FIELD_LIMITS,
  formatPhoneE164Like,
  getEmailRules,
  getNameRules,
  getPasswordRules,
} from "../../utils/formValidation";
import toast from "react-hot-toast";

const Register = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [socialLoading, setSocialLoading] = useState("");
  const [registeredInfo, setRegisteredInfo] = useState(null);

  // Dual OTP verification step state (Step 2)
  const [emailOtpCode, setEmailOtpCode] = useState("");
  const [emailOtpSending, setEmailOtpSending] = useState(false);
  const [emailOtpVerifying, setEmailOtpVerifying] = useState(false);
  const [emailOtpSentFlag, setEmailOtpSentFlag] = useState(false);

  const [phoneOtpCode, setPhoneOtpCode] = useState("");
  const [phoneOtpSending, setPhoneOtpSending] = useState(false);
  const [phoneOtpVerifying, setPhoneOtpVerifying] = useState(false);
  const [phoneConfirmation, setPhoneConfirmation] = useState(null);

  const navigate = useNavigate();
  const { login, updateVerificationStatus } = useAuthStore();
  const firebaseReady = isFirebaseConfigured();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onTouched",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
    },
  });

  const handleSocialSignup = async (provider) => {
    if (!firebaseReady) {
      toast.error("Social signup requires Firebase configuration in client environment.");
      return;
    }
    setSocialLoading(provider);
    try {
      const { idToken } =
        provider === "google" ? await signInWithGoogle() : await signInWithFacebook();
      const userData = await api.firebaseLogin({ idToken });
      login(userData, userData.token);
      toast.success(`Welcome, ${userData.name || "Patient"}! Account ready 🎉`);
      navigate("/patient/dashboard");
    } catch (err) {
      toast.error(err?.message || "Social registration failed.");
    } finally {
      setSocialLoading("");
    }
  };

  const onSubmit = async (values) => {
    try {
      const trimmedEmail = values.email.trim();
      const formattedPhone = formatPhoneE164Like(values.phone);

      const createdUser = await api.registerUser({
        name: values.name.trim(),
        email: trimmedEmail,
        phone: formattedPhone,
        password: values.password,
      });

      login(createdUser, createdUser.token);
      setRegisteredInfo({
        name: createdUser.name,
        email: createdUser.email || trimmedEmail,
        phone: createdUser.phone || formattedPhone,
      });
      setEmailOtpSentFlag(Boolean(createdUser.emailOtpSent));

      if (createdUser.emailOtpSent) {
        toast.success("Account created! Verify via Email OTP or Mobile OTP below.");
      } else {
        toast.success("Account created! Verify your Email or Mobile number below.");
      }
    } catch (err) {
      toast.error(err?.message || "Failed to create account. Please try again.");
    }
  };

  const handleSendEmailOtp = async () => {
    if (!registeredInfo?.email) return;
    setEmailOtpSending(true);
    try {
      const res = await api.sendEmailOtp({ email: registeredInfo.email });
      setEmailOtpSentFlag(true);
      toast.success(res.message || "Email OTP sent!");
    } catch (err) {
      toast.error(err?.message || "Unable to send Email OTP.");
    } finally {
      setEmailOtpSending(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (!/^\d{6}$/.test(emailOtpCode.trim())) {
      toast.error("Please enter the 6-digit Email OTP.");
      return;
    }
    setEmailOtpVerifying(true);
    try {
      const res = await api.verifyAccountOtp({
        email: registeredInfo.email,
        otp: emailOtpCode.trim(),
      });
      updateVerificationStatus({
        isEmailVerified: Boolean(res.isEmailVerified),
        isPhoneVerified: Boolean(res.isPhoneVerified),
      });
      toast.success("Email verified! Welcome to Dr. Rashi's Clinic 🎉");
      navigate("/patient/dashboard");
    } catch (err) {
      toast.error(err?.message || "Invalid or expired Email OTP.");
    } finally {
      setEmailOtpVerifying(false);
    }
  };

  const handleSendPhoneOtp = async () => {
    if (!firebaseReady) {
      toast.error("Mobile SMS OTP requires Firebase configuration in client environment.");
      return;
    }
    setPhoneOtpSending(true);
    try {
      const confirmation = await sendFirebasePhoneOtp(
        registeredInfo.phone,
        "register-recaptcha-container"
      );
      setPhoneConfirmation(confirmation);
      toast.success(`6-digit SMS OTP sent to ${registeredInfo.phone}`);
    } catch (err) {
      resetFirebaseRecaptcha();
      toast.error(err?.message || "Unable to send SMS OTP.");
    } finally {
      setPhoneOtpSending(false);
    }
  };

  const handleVerifyPhoneOtp = async () => {
    if (!/^\d{6}$/.test(phoneOtpCode.trim())) {
      toast.error("Please enter the 6-digit Mobile SMS OTP.");
      return;
    }
    setPhoneOtpVerifying(true);
    try {
      const { idToken } = await confirmFirebasePhoneOtp(phoneConfirmation, phoneOtpCode.trim());
      const res = await api.verifyAccountOtp({ firebaseIdToken: idToken });
      updateVerificationStatus({
        isEmailVerified: Boolean(res.isEmailVerified),
        isPhoneVerified: Boolean(res.isPhoneVerified),
      });
      toast.success("Mobile number verified! Welcome to Dr. Rashi's Clinic 🎉");
      navigate("/patient/dashboard");
    } catch (err) {
      toast.error(err?.message || "Invalid or expired SMS OTP.");
    } finally {
      setPhoneOtpVerifying(false);
    }
  };

  if (registeredInfo) {
    return (
      <section className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top,_#eef2ff,_#ffffff_70%)] dark:bg-[radial-gradient(circle_at_top,_#1e1b4b,_#0f172a_70%)] px-4 py-12">
        <div className="w-full max-w-lg bg-white/85 dark:bg-gray-800/85 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/50 dark:border-gray-700 space-y-5">
          <div className="text-center">
            <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/60 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-2xl mx-auto mb-3 shadow-inner">
              <FiCheckCircle />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">
              Verify Your Account
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
              Hi <span className="font-semibold">{registeredInfo.name}</span>, verify using{" "}
              {registeredInfo.email ? "either Email OTP or Mobile SMS OTP" : "your Mobile SMS OTP"}.
            </p>
          </div>

          {/* Option A: Email OTP (shown only when patient provided an email) */}
          {registeredInfo.email && (
            <div className="p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-white">
                  <FiMail className="text-indigo-600" />
                  <span>Option 1: Email OTP</span>
                </div>
                <button
                  type="button"
                  disabled={emailOtpSending}
                  onClick={handleSendEmailOtp}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
                >
                  {emailOtpSending
                    ? "Sending..."
                    : emailOtpSentFlag
                    ? "Resend OTP"
                    : "Send Email OTP"}
                </button>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Email: <span className="font-semibold">{registeredInfo.email}</span>
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={emailOtpCode}
                  onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit Email OTP"
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm tracking-widest font-bold dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  disabled={emailOtpVerifying}
                  onClick={handleVerifyEmailOtp}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition disabled:opacity-50"
                >
                  {emailOtpVerifying ? "Checking..." : "Verify"}
                </button>
              </div>
            </div>
          )}

          {/* Option B: Mobile SMS OTP */}
          <div className="p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-white">
                <FiSmartphone className="text-emerald-600" />
                <span>{registeredInfo.email ? "Option 2: Mobile SMS OTP" : "Verify via Mobile SMS OTP"}</span>
              </div>
              <button
                type="button"
                disabled={phoneOtpSending}
                onClick={handleSendPhoneOtp}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline disabled:opacity-50"
              >
                {phoneOtpSending
                  ? "Sending..."
                  : phoneConfirmation
                  ? "Resend SMS"
                  : "Send SMS OTP"}
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Mobile: <span className="font-semibold">{registeredInfo.phone}</span>
            </p>
            {phoneConfirmation && (
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={phoneOtpCode}
                  onChange={(e) => setPhoneOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit SMS OTP"
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm tracking-widest font-bold dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  disabled={phoneOtpVerifying}
                  onClick={handleVerifyPhoneOtp}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition disabled:opacity-50"
                >
                  {phoneOtpVerifying ? "Checking..." : "Verify"}
                </button>
              </div>
            )}
            <div id="register-recaptcha-container" />
          </div>

          <button
            type="button"
            onClick={() => navigate("/patient/dashboard")}
            className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900 transition"
          >
            Continue to Patient Dashboard (Verify Later)
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top,_#eef2ff,_#ffffff_70%)] dark:bg-[radial-gradient(circle_at_top,_#1e1b4b,_#0f172a_70%)] px-4 py-12">
      <div className="w-full max-w-md bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl p-8 sm:p-10 shadow-2xl border border-white/50 dark:border-gray-700">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950/60 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-2xl mx-auto mb-3 shadow-inner">
            <FiUserPlus />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            Patient Registration
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Register with Mobile Number (Email optional) or quick social login
          </p>
        </div>

        {/* Patient Social Quick Sign Up */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button
            type="button"
            disabled={Boolean(socialLoading)}
            onClick={() => handleSocialSignup("google")}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-200 transition disabled:opacity-50"
          >
            <FaGoogle className="text-rose-500 text-sm" />
            {socialLoading === "google" ? "Connecting..." : "Google"}
          </button>

          <button
            type="button"
            disabled={Boolean(socialLoading)}
            onClick={() => handleSocialSignup("facebook")}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-200 transition disabled:opacity-50"
          >
            <FaFacebookF className="text-blue-600 text-sm" />
            {socialLoading === "facebook" ? "Connecting..." : "Facebook"}
          </button>
        </div>

        <div className="mb-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Or register with phone
          </span>
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Full Name
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.NAME_MAX}
              placeholder="Enter patient full name"
              {...register("name", getNameRules())}
              className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                errors.name ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
              } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
            />
            <FieldError message={errors.name?.message} />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1">
              Mobile / WhatsApp Number *
            </label>
            <PhoneField name="phone" control={control} error={errors.phone?.message} />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Email Address
              </label>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                Optional (Can skip for phone-only)
              </span>
            </div>
            <input
              type="email"
              maxLength={FIELD_LIMITS.EMAIL_MAX}
              placeholder="you@email.com (optional)"
              {...register("email", getEmailRules({ required: false }))}
              className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                errors.email ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
              } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
            />
            <FieldError message={errors.email?.message} />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Password
            </label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                maxLength={FIELD_LIMITS.PASSWORD_MAX}
                placeholder="Choose secure password (6–64 chars)"
                {...register("password", getPasswordRules())}
                className={`w-full px-4 py-2.5 rounded-xl border ${
                  errors.password ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
            <FieldError message={errors.password?.message} />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-95 transition disabled:opacity-50 mt-2"
          >
            {isSubmitting ? "Creating Account..." : "Create Patient Account"}
          </button>
        </form>

        <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </section>
  );
};

export default Register;
