// src/views/auth/ForgotPassword.jsx
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { FiKey, FiEye, FiEyeOff, FiArrowLeft, FiCheckCircle } from "react-icons/fi";
import { api } from "../../services/api";
import { FieldError } from "../../components/common/FieldError";
import toast from "react-hot-toast";

const ForgotPassword = () => {
  const [step, setStep] = useState("verify"); // "verify" | "reset"
  const [mode, setMode] = useState("verified-phone");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  const {
    register: registerVerify,
    handleSubmit: handleVerifySubmit,
    formState: { errors: verifyErrors, isSubmitting: isVerifying },
  } = useForm({
    mode: "onTouched",
    defaultValues: { email: "", phone: "" },
  });

  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    watch: watchReset,
    setValue: setResetValue,
    formState: { errors: resetErrors, isSubmitting: isResetting },
  } = useForm({
    mode: "onTouched",
    defaultValues: { resetToken: "", newPassword: "", confirmPassword: "" },
  });

  const watchedNewPassword = watchReset("newPassword");

  const onVerifyAccount = async (values) => {
    try {
      const cleanEmail = values.email.trim();
      const data = await api.forgotPassword({
        email: cleanEmail,
        phone: values.phone.trim(),
      });
      setVerifiedEmail(cleanEmail);
      setMode(data.mode || "email");
      if (data.resetToken) {
        setResetValue("resetToken", data.resetToken);
      }
      setStep("reset");
      toast.success(data.message || "Proceed to reset your password");
    } catch (err) {
      toast.error(err?.message || "Verification failed");
    }
  };

  const onResetPassword = async (values) => {
    try {
      const data = await api.resetPassword({
        email: verifiedEmail,
        token: values.resetToken.trim(),
        newPassword: values.newPassword,
      });
      toast.success(data.message || "Password updated! Please sign in.");
      navigate("/login");
    } catch (err) {
      toast.error(err?.message || "Could not reset password");
    }
  };

  return (
    <section className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top,_#eef2ff,_#ffffff_70%)] dark:bg-[radial-gradient(circle_at_top,_#1e1b4b,_#0f172a_70%)] px-4 py-12">
      <div className="w-full max-w-md bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl p-8 sm:p-10 shadow-2xl border border-white/50 dark:border-gray-700">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950/60 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-2xl mx-auto mb-3 shadow-inner">
            <FiKey />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            {step === "verify" ? "Forgot Password" : "Set New Password"}
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            {step === "verify"
              ? "Verify your patient email & registered phone to reset access"
              : "Choose a strong password (minimum 6 characters)"}
          </p>
        </div>

        {step === "verify" ? (
          <form noValidate onSubmit={handleVerifySubmit(onVerifyAccount)} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Registered Email Address
              </label>
              <input
                type="email"
                placeholder="patient@example.com"
                {...registerVerify("email", {
                  required: "Registered email address is required",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Enter a valid email address",
                  },
                })}
                className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                  verifyErrors.email ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
              />
              <FieldError message={verifyErrors.email?.message} />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Registered Phone Number
              </label>
              <input
                type="tel"
                placeholder="+91 98765 43210"
                {...registerVerify("phone", {
                  required: "Registered phone number is required",
                  validate: (v) =>
                    v.replace(/\D/g, "").length >= 10 || "Enter a valid 10-digit phone number",
                })}
                className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                  verifyErrors.phone ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
              />
              <FieldError message={verifyErrors.phone?.message} />
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
            >
              {isVerifying ? "Verifying Account..." : "Verify & Continue"}
            </button>
          </form>
        ) : (
          <form noValidate onSubmit={handleResetSubmit(onResetPassword)} className="space-y-4">
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <FiCheckCircle className="shrink-0" />
              <span>
                {mode === "email"
                  ? `Enter the 6-digit code sent to ${verifiedEmail}`
                  : `Identity verified for ${verifiedEmail}`}
              </span>
            </div>

            {mode === "email" && (
              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  6-Digit Reset Code
                </label>
                <input
                  type="text"
                  placeholder="Enter code from email"
                  {...registerReset("resetToken", {
                    required: "Reset code is required",
                  })}
                  className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                    resetErrors.resetToken
                      ? "border-rose-400"
                      : "border-gray-200 dark:border-gray-700"
                  } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
                />
                <FieldError message={resetErrors.resetToken?.message} />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                New Password
              </label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  {...registerReset("newPassword", {
                    required: "New password is required",
                    minLength: {
                      value: 6,
                      message: "Password must be at least 6 characters",
                    },
                  })}
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    resetErrors.newPassword
                      ? "border-rose-400"
                      : "border-gray-200 dark:border-gray-700"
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
              <FieldError message={resetErrors.newPassword?.message} />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Confirm New Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                {...registerReset("confirmPassword", {
                  required: "Please confirm your new password",
                  validate: (val) => val === watchedNewPassword || "Passwords do not match",
                })}
                className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                  resetErrors.confirmPassword
                    ? "border-rose-400"
                    : "border-gray-200 dark:border-gray-700"
                } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
              />
              <FieldError message={resetErrors.confirmPassword?.message} />
            </div>

            <button
              type="submit"
              disabled={isResetting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
            >
              {isResetting ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        )}

        <div className="flex justify-center text-xs mt-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
          >
            <FiArrowLeft /> Back to Sign In
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ForgotPassword;
