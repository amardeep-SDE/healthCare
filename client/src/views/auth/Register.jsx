// src/views/auth/Register.jsx
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff, FiUserPlus } from "react-icons/fi";
import { useAuthStore } from "../../store/useAuthStore";
import { api } from "../../services/api";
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

  const navigate = useNavigate();
  const { login } = useAuthStore();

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

  const onSubmit = async (values) => {
    try {
      const createdUser = await api.registerUser({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: formatPhoneE164Like(values.phone),
        password: values.password,
      });

      login(createdUser, createdUser.token);
      toast.success("Registration complete! Welcome to Dr. Rashi's Clinic 🎉");
      navigate("/patient/dashboard");
    } catch (err) {
      toast.error(err?.message || "Failed to create account. Please try again.");
    }
  };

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
            Create an account to book consultations & track treatment
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Full Name
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.NAME_MAX}
              placeholder="Enter your full name"
              {...register("name", getNameRules())}
              className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                errors.name ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
              } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
            />
            <FieldError message={errors.name?.message} />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Email Address
            </label>
            <input
              type="email"
              maxLength={FIELD_LIMITS.EMAIL_MAX}
              placeholder="you@email.com"
              {...register("email", getEmailRules())}
              className={`w-full mt-1 px-4 py-2.5 rounded-xl border ${
                errors.email ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
              } bg-white dark:bg-gray-900 text-sm dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none`}
            />
            <FieldError message={errors.email?.message} />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1">
              WhatsApp Phone Number
            </label>
            <PhoneField name="phone" control={control} error={errors.phone?.message} />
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
