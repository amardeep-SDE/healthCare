// src/views/auth/Login.jsx
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import {
  FiEye,
  FiEyeOff,
  FiLock,
  FiShield,
  FiSmartphone,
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
  getIdentifierRules,
  getOtpRules,
  getPasswordRules,
} from "../../utils/formValidation";
import toast from "react-hot-toast";

const Login = () => {
  const [loginMode, setLoginMode] = useState("password"); // "password" | "phone-otp"
  const [showPassword, setShowPassword] = useState(false);
  const [socialLoading, setSocialLoading] = useState(""); // "" | "google" | "facebook"
  const [otpConfirmation, setOtpConfirmation] = useState(null);
  const [otpSending, setOtpSending] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuthStore();
  const firebaseReady = isFirebaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onTouched",
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  const {
    register: registerOtp,
    control: otpControl,
    handleSubmit: handleOtpSubmit,
    getValues: getOtpValues,
    trigger: triggerOtpField,
    formState: { errors: otpErrors, isSubmitting: isOtpVerifying },
  } = useForm({
    mode: "onTouched",
    defaultValues: {
      phone: "",
      otp: "",
    },
  });

  const completeLoginRedirect = (userData) => {
    login(userData, userData.token);
    if (userData.role === "doctor") {
      toast.success(`Welcome, ${userData.name || "Dr. Rashi"}! Accessing Clinic Control.`);
      navigate("/doctor/dashboard");
    } else {
      toast.success(`Welcome back, ${userData.name || "Patient"}! Accessing Patient Portal.`);
      navigate("/patient/dashboard");
    }
  };

  const onPasswordSubmit = async (values) => {
    try {
      const userData = await api.loginUser({
        identifier: values.identifier.trim(),
        password: values.password,
      });
      completeLoginRedirect(userData);
    } catch (err) {
      toast.error(err?.message || "Invalid email/mobile number or password");
    }
  };

  const handleSocialLogin = async (provider) => {
    if (!firebaseReady) {
      toast.error("Social login requires Firebase configuration in client environment.");
      return;
    }
    setSocialLoading(provider);
    try {
      const { idToken } =
        provider === "google" ? await signInWithGoogle() : await signInWithFacebook();
      const userData = await api.firebaseLogin({ idToken });
      completeLoginRedirect(userData);
    } catch (err) {
      toast.error(err?.message || "Social sign-in failed. Please try again.");
    } finally {
      setSocialLoading("");
    }
  };

  const handleSendPhoneOtp = async () => {
    const validPhone = await triggerOtpField("phone");
    if (!validPhone) return;

    if (!firebaseReady) {
      toast.error("Mobile SMS OTP requires Firebase configuration in client environment.");
      return;
    }

    setOtpSending(true);
    try {
      const formattedPhone = formatPhoneE164Like(getOtpValues("phone"));
      const confirmation = await sendFirebasePhoneOtp(
        formattedPhone,
        "login-recaptcha-container"
      );
      setOtpConfirmation(confirmation);
      toast.success(`6-digit SMS OTP sent to ${formattedPhone}`);
    } catch (err) {
      resetFirebaseRecaptcha();
      toast.error(err?.message || "Unable to send SMS OTP right now.");
    } finally {
      setOtpSending(false);
    }
  };

  const onVerifyPhoneOtp = async (values) => {
    try {
      const { idToken } = await confirmFirebasePhoneOtp(otpConfirmation, values.otp);
      const userData = await api.firebaseLogin({
        idToken,
        phone: formatPhoneE164Like(values.phone),
      });
      completeLoginRedirect(userData);
    } catch (err) {
      toast.error(err?.message || "Invalid or expired SMS OTP.");
    }
  };

  return (
    <section className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top,_#eef2ff,_#ffffff_70%)] dark:bg-[radial-gradient(circle_at_top,_#1e1b4b,_#0f172a_70%)] px-4 py-12">
      <div className="w-full max-w-md bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl p-8 sm:p-10 shadow-2xl border border-white/50 dark:border-gray-700">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950/60 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-2xl mx-auto mb-3 shadow-inner">
            <FiShield />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            Welcome Back
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Sign in to Dr. Rashi&apos;s Clinic &amp; Patient Care Portal
          </p>
        </div>

        {/* Mode Switcher: Password vs Mobile SMS OTP */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-gray-100 dark:bg-gray-900/70 mb-5">
          <button
            type="button"
            onClick={() => setLoginMode("password")}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
              loginMode === "password"
                ? "bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-800"
            }`}
          >
            <FiLock /> Email / Phone
          </button>
          <button
            type="button"
            onClick={() => setLoginMode("phone-otp")}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
              loginMode === "phone-otp"
                ? "bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-800"
            }`}
          >
            <FiSmartphone /> Mobile OTP
          </button>
        </div>

        {loginMode === "password" ? (
          <form noValidate onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-4">
            {/* Email or Mobile Number */}
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Email Address or Mobile Number
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.EMAIL_MAX}
                placeholder="email@example.com or 9876543210"
                {...register("identifier", getIdentifierRules())}
                className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                  errors.identifier ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
              />
              <FieldError message={errors.identifier?.message} />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  maxLength={FIELD_LIMITS.PASSWORD_MAX}
                  {...register("password", getPasswordRules({ enforceLength: false }))}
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
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
            >
              {isSubmitting ? "Signing in..." : "Sign In to Clinic"}
            </button>
          </form>
        ) : (
          <form noValidate onSubmit={handleOtpSubmit(onVerifyPhoneOtp)} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                Patient Mobile Number
              </label>
              <PhoneField
                name="phone"
                control={otpControl}
                error={otpErrors.phone?.message}
                disabled={Boolean(otpConfirmation)}
              />
            </div>

            {!otpConfirmation ? (
              <button
                type="button"
                disabled={otpSending}
                onClick={handleSendPhoneOtp}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
              >
                {otpSending ? "Sending SMS OTP..." : "Send 6-Digit SMS OTP"}
              </button>
            ) : (
              <>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Enter SMS OTP
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        resetFirebaseRecaptcha();
                        setOtpConfirmation(null);
                      }}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Change number / Resend
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    {...registerOtp("otp", getOtpRules())}
                    className={`w-full mt-1 px-4 py-2.5 rounded-xl border tracking-widest font-bold text-center ${
                      otpErrors.otp ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                    } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
                  />
                  <FieldError message={otpErrors.otp?.message} />
                </div>

                <button
                  type="submit"
                  disabled={isOtpVerifying}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
                >
                  {isOtpVerifying ? "Verifying OTP..." : "Verify & Sign In"}
                </button>
              </>
            )}

            {!firebaseReady && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 text-center">
                Firebase SMS OTP keys are not configured yet; use Email / Phone + Password tab meanwhile.
              </p>
            )}
            <div id="login-recaptcha-container" />
          </form>
        )}

        {/* Patient Social Login Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Patient Quick Sign In
          </span>
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={Boolean(socialLoading)}
            onClick={() => handleSocialLogin("google")}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-200 transition disabled:opacity-50"
          >
            <FaGoogle className="text-rose-500 text-sm" />
            {socialLoading === "google" ? "Connecting..." : "Google"}
          </button>

          <button
            type="button"
            disabled={Boolean(socialLoading)}
            onClick={() => handleSocialLogin("facebook")}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-200 transition disabled:opacity-50"
          >
            <FaFacebookF className="text-blue-600 text-sm" />
            {socialLoading === "facebook" ? "Connecting..." : "Facebook"}
          </button>
        </div>
        <p className="text-[11px] text-center text-gray-400 mt-2">
          For Patients only • Doctor Admin signs in with Email &amp; Password
        </p>

        <div className="flex justify-between text-xs mt-6 text-gray-500 dark:text-gray-400">
          <span>New Patient?</span>
          <Link to="/register" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
            Register Account
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Login;
