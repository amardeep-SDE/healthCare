// src/views/patient/PatientProfile.jsx
import React, { useState, useMemo, useCallback, useEffect, memo } from "react";
import { useForm } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiCalendar,
  FiActivity,
  FiUploadCloud,
  FiFileText,
  FiDownload,
  FiTrash2,
  FiShield,
  FiEdit2,
  FiCheck,
  FiAlertCircle,
  FiPlus,
} from "react-icons/fi";
import { FaHeartbeat, FaNotesMedical, FaAllergies, FaVenusMars } from "react-icons/fa";
import { useAuthStore } from "../../store/useAuthStore";
import { api } from "../../services/api";
import { FieldError } from "../../components/common/FieldError";
import { PhoneField } from "../../components/common/PhoneField";
import {
  FIELD_LIMITS,
  VALIDATION_ERRORS,
  formatPhoneE164Like,
  getEmailRules,
  getNameRules,
} from "../../utils/formValidation";
import toast from "react-hot-toast";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

// Memoized Stat Item
const VitalBadge = memo(({ label, value, unit, icon, statusColor = "text-indigo-600" }) => (
  <div className="bg-gray-50 dark:bg-gray-800/80 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
    <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold mb-1">
      {icon}
      <span>{label}</span>
    </div>
    <div className="flex items-baseline gap-1">
      <span className={`text-xl font-black ${statusColor}`}>{value}</span>
      {unit && <span className="text-xs text-gray-500 font-medium">{unit}</span>}
    </div>
  </div>
));
VitalBadge.displayName = "VitalBadge";

export const PatientProfile = () => {
  const { user, token, login } = useAuthStore();
  const [activeTab, setActiveTab] = useState("vitals"); // "vitals" | "homeopathy" | "reports"
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [patientCaseId, setPatientCaseId] = useState(null);
  const [registeredSince, setRegisteredSince] = useState("Active Clinic Member");

  // Profile Form State (hydrated from API; empty cleanly when unrecorded)
  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    age: user?.age || "",
    dob: user?.dob || "",
    gender: user?.gender || "Female",
    bloodGroup: user?.bloodGroup || "O+",
    height: user?.height || 165, // cm
    weight: user?.weight || 58, // kg
    address: user?.address || "",
    emergencyContact: user?.emergencyContact || "",
    // Homeopathic Specific Constitutional Data
    thermalPreference: "",
    allergies: [],
    chronicConditions: [],
    familyHistory: "",
    dietHabits: "",
    sleepQuality: "",
  });

  // React Hook Form instances for Profile and Health Locker Upload
  const {
    register: registerProfile,
    control: profileControl,
    handleSubmit: handleProfileSubmit,
    reset: resetProfileForm,
    formState: { errors: profileErrors },
  } = useForm({
    mode: "onTouched",
    defaultValues: profileData,
  });

  const {
    register: registerDoc,
    handleSubmit: handleDocSubmit,
    reset: resetDocForm,
    formState: { errors: docErrors },
  } = useForm({
    mode: "onTouched",
    defaultValues: { uploadTitle: "", uploadType: "Lab Report (PDF)" },
  });

  // Health Locker Uploaded Documents (hydrated dynamically from DB)
  const [documents, setDocuments] = useState([]);

  // Hydrate profile & Health Locker documents from backend DB / local cache
  useEffect(() => {
    let active = true;

    const loadProfileAndLocker = async () => {
      const [remoteUser, patientCase] = await Promise.all([
        api.fetchUserProfile(token),
        api.fetchPatientTracing(),
      ]);

      if (!active) return;

      if (patientCase?._id) {
        setPatientCaseId(patientCase._id);
      }

      const regDateRaw = remoteUser?.createdAt || patientCase?.createdAt;
      if (regDateRaw) {
        const parsedReg = new Date(regDateRaw);
        if (!Number.isNaN(parsedReg.getTime())) {
          setRegisteredSince(
            `Registered Since ${parsedReg.toLocaleDateString("en-US", {
              month: "short",
              year: "numeric",
            })}`
          );
        }
      }

      const authUser = useAuthStore.getState().user;
      const mergedProfile = {
        name: "",
        email: "",
        phone: "",
        age: "",
        dob: "",
        gender: "Female",
        bloodGroup: "O+",
        height: 165,
        weight: 58,
        address: "",
        emergencyContact: "",
        thermalPreference: "",
        allergies: [],
        chronicConditions: [],
        familyHistory: "",
        dietHabits: "",
        sleepQuality: "",
        ...(authUser
          ? {
              name: authUser.name || "",
              email: authUser.email || "",
              phone: authUser.phone || "",
              age: authUser.age || "",
              dob: authUser.dob || "",
              gender: authUser.gender || "Female",
              bloodGroup: authUser.bloodGroup || "O+",
              height: authUser.height || 165,
              weight: authUser.weight || 58,
              address: authUser.address ?? "",
              emergencyContact: authUser.emergencyContact ?? "",
            }
          : {}),
        ...(remoteUser
          ? {
              name: remoteUser.name || authUser?.name || "",
              email: remoteUser.email || authUser?.email || "",
              phone: remoteUser.phone || authUser?.phone || "",
              age: remoteUser.age || authUser?.age || "",
              dob: remoteUser.dob || authUser?.dob || "",
              gender: remoteUser.gender || authUser?.gender || "Female",
              bloodGroup: remoteUser.bloodGroup || authUser?.bloodGroup || "O+",
              height: remoteUser.height || authUser?.height || 165,
              weight: remoteUser.weight || authUser?.weight || 58,
              address: remoteUser.address ?? authUser?.address ?? "",
              emergencyContact: remoteUser.emergencyContact ?? authUser?.emergencyContact ?? "",
            }
          : {}),
        ...(patientCase
          ? {
              name: remoteUser?.name || patientCase.patientName || authUser?.name || "",
              phone: remoteUser?.phone || patientCase.patientPhone || authUser?.phone || "",
              thermalPreference: patientCase.thermalPreference || "",
              allergies:
                Array.isArray(patientCase.allergies) && patientCase.allergies.length > 0
                  ? patientCase.allergies
                  : [],
              chronicConditions:
                Array.isArray(patientCase.chronicConditions) && patientCase.chronicConditions.length > 0
                  ? patientCase.chronicConditions
                  : [],
              familyHistory: patientCase.familyHistory || "",
              dietHabits: patientCase.dietHabits || "",
              sleepQuality: patientCase.sleepQuality || "",
            }
          : {}),
      };

      setProfileData(mergedProfile);
      resetProfileForm(mergedProfile);

      if (Array.isArray(patientCase?.documents)) {
        setDocuments(
          patientCase.documents.map((doc) => ({
            ...doc,
            id: doc._id || doc.docCode || doc.id,
          }))
        );
      } else {
        try {
          const cachedDocs = JSON.parse(localStorage.getItem("hp_patient_documents") || "[]");
          if (Array.isArray(cachedDocs)) {
            setDocuments(cachedDocs);
          }
        } catch {
          setDocuments([]);
        }
      }
    };

    loadProfileAndLocker();
    return () => {
      active = false;
    };
  }, [token, resetProfileForm]);

  // Upload modal state
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Memoized BMI Calculation
  const bmiData = useMemo(() => {
    const heightInMeters = profileData.height / 100;
    if (heightInMeters <= 0) return { bmi: 0, status: "N/A", color: "text-gray-500" };
    const bmi = (profileData.weight / (heightInMeters * heightInMeters)).toFixed(1);

    if (bmi < 18.5) return { bmi, status: "Underweight", color: "text-amber-500" };
    if (bmi <= 24.9) return { bmi, status: "Healthy Weight", color: "text-emerald-500" };
    if (bmi <= 29.9) return { bmi, status: "Overweight", color: "text-amber-500" };
    return { bmi, status: "Obese", color: "text-rose-500" };
  }, [profileData.height, profileData.weight]);

  // Memoized Completeness Percentage
  const completeness = useMemo(() => {
    const fields = [
      profileData.name,
      profileData.email,
      profileData.phone,
      profileData.bloodGroup,
      profileData.thermalPreference,
      profileData.allergies.length,
      profileData.chronicConditions.length,
      profileData.familyHistory,
    ];
    const filled = fields.filter(Boolean).length;
    return Math.round((filled / fields.length) * 100);
  }, [profileData]);

  // Handlers with useCallback
  const onSaveProfileSubmit = useCallback(
    async (values) => {
      const nextProfile = {
        ...profileData,
        ...values,
        name: values.name?.trim() || "",
        phone: formatPhoneE164Like(values.phone),
        height: Number(values.height) || profileData.height,
        weight: Number(values.weight) || profileData.weight,
      };
      setIsSaving(true);
      try {
        const result = await api.savePatientProfile({
          profileData: nextProfile,
          patientCaseId,
          token,
        });

        setProfileData(nextProfile);
        if (user) {
          login(
            {
              ...user,
              name: nextProfile.name,
              phone: nextProfile.phone,
            },
            token
          );
        }

        setIsEditing(false);
        toast.success(
          result.syncedWithServer
            ? "Medical profile saved & synced with clinic database!"
            : "Medical profile saved locally!"
        );
      } finally {
        setIsSaving(false);
      }
    },
    [profileData, patientCaseId, token, user, login]
  );

  const onAddDocumentSubmit = useCallback(
    async (values) => {
      setIsUploading(true);
      try {
        let fileUrl = null;
        const calculatedSize = selectedFile
          ? `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB`
          : "1.5 MB";

        if (selectedFile) {
          const uploadResult = await api.uploadClinicalFile(selectedFile);
          if (uploadResult.uploaded && uploadResult.fileUrl) {
            fileUrl = uploadResult.fileUrl;
            toast.success("File stored safely on clinic server!");
          }
        }

        const docPayload = {
          title: values.uploadTitle.trim(),
          type: values.uploadType,
          size: calculatedSize,
          fileUrl,
          doctorNotes: "Uploaded by patient for case evaluation.",
        };

        const result = await api.addPatientDocument({
          patientCaseId,
          document: docPayload,
        });

        if (result.synced && Array.isArray(result.documents)) {
          setDocuments(
            result.documents.map((doc) => ({
              ...doc,
              id: doc._id || doc.docCode || doc.id,
            }))
          );
        } else {
          setDocuments((prev) => [
            {
              id: `DOC-${Math.floor(100 + Math.random() * 900)}`,
              date: new Date().toISOString().split("T")[0],
              ...docPayload,
            },
            ...prev,
          ]);
        }

        resetDocForm({ uploadTitle: "", uploadType: values.uploadType });
        setSelectedFile(null);
        toast.success(
          result.synced
            ? "Medical record saved to Health Locker database!"
            : "Medical record saved to your Health Locker!"
        );
      } finally {
        setIsUploading(false);
      }
    },
    [selectedFile, patientCaseId, resetDocForm]
  );

  const handleDeleteDocument = useCallback(
    async (id) => {
      if (window.confirm("Delete this document from your Health Locker?")) {
        const result = await api.deletePatientDocument({ patientCaseId, docId: id });
        if (result.synced && Array.isArray(result.documents)) {
          setDocuments(
            result.documents.map((doc) => ({
              ...doc,
              id: doc._id || doc.docCode || doc.id,
            }))
          );
        } else {
          setDocuments((prev) => prev.filter((d) => (d._id || d.docCode || d.id) !== id));
        }
        toast.success("Document removed.");
      }
    },
    [patientCaseId]
  );

  return (
    <div className="min-h-screen bg-gray-50/70 dark:bg-gray-950 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Profile Card Header */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 sm:p-8 border border-gray-100 dark:border-gray-700 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            <div className="relative">
              <img
                src={user?.avatar || "/pwa-192x192.png?v=2"}
                alt={profileData.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-indigo-100 dark:border-indigo-900 shadow-lg"
              />
              <span className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider shadow">
                Active
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-0.5 rounded-lg border border-indigo-100 dark:border-indigo-900">
                  Patient ID: HP-{String(patientCaseId || user?._id || "CLINIC").slice(-6).toUpperCase()}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                  Blood Group: {profileData.bloodGroup}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
                {profileData.name}
              </h1>

              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
                Primary Doctor: <strong className="text-indigo-600 dark:text-indigo-400">Dr. Rashi Shrivastava (BHMS)</strong> • {registeredSince}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mt-3">
                <span className="flex items-center gap-1.5"><FiPhone /> {profileData.phone}</span>
                <span className="flex items-center gap-1.5"><FiMail /> {profileData.email}</span>
                <span className="flex items-center gap-1.5"><FiCalendar /> DOB: {profileData.dob} ({profileData.age} yrs)</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center md:items-end gap-3 w-full md:w-auto">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-600/30 transition hover:scale-105"
            >
              <FiEdit2 /> {isEditing ? "Cancel Editing" : "Edit Profile"}
            </button>

            {/* Profile Completion Bar */}
            <div className="w-full md:w-48 bg-gray-100 dark:bg-gray-700 rounded-full h-2 overflow-hidden mt-1">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${completeness}%` }}
              />
            </div>
            <span className="text-[11px] text-gray-400 font-medium">
              Medical Case Profile: {completeness}% Complete
            </span>
          </div>
        </div>

        {/* Quick Vitals Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <VitalBadge
            label="Height"
            value={profileData.height}
            unit="cm"
            icon={<FiActivity />}
          />
          <VitalBadge
            label="Weight"
            value={profileData.weight}
            unit="kg"
            icon={<FiActivity />}
          />
          <VitalBadge
            label="BMI Index"
            value={bmiData.bmi}
            unit={bmiData.status}
            icon={<FaHeartbeat />}
            statusColor={bmiData.color}
          />
          <VitalBadge
            label="Blood Group"
            value={profileData.bloodGroup}
            unit="RH Positive"
            icon={<FiShield />}
            statusColor="text-rose-600"
          />
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-gray-200 dark:border-gray-700 pb-2 overflow-x-auto">
          {[
            { id: "vitals", label: "Personal & Contact", icon: <FiUser /> },
            { id: "homeopathy", label: "Homeopathic Case History", icon: <FaNotesMedical /> },
            { id: "reports", label: "Health Locker & Reports", icon: <FiFileText /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${activeTab === tab.id
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Personal & Contact */}
        {activeTab === "vitals" && (
          <form
            noValidate
            onSubmit={handleProfileSubmit(onSaveProfileSubmit)}
            className="bg-white dark:bg-gray-800 rounded-3xl p-6 sm:p-8 border border-gray-100 dark:border-gray-700 shadow-sm space-y-6"
          >
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FiUser className="text-indigo-600" /> Personal & Emergency Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 text-xs sm:text-sm">
              <div>
                <label className="block text-gray-500 font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.NAME_MAX}
                  disabled={!isEditing}
                  {...registerProfile("name", getNameRules())}
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    profileErrors.name ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white disabled:opacity-75 outline-none`}
                />
                <FieldError message={profileErrors.name?.message} />
              </div>

              <div>
                <label className="block text-gray-500 font-semibold mb-1">Email Address</label>
                <input
                  type="email"
                  maxLength={FIELD_LIMITS.EMAIL_MAX}
                  disabled={!isEditing}
                  {...registerProfile("email", getEmailRules({ required: false }))}
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    profileErrors.email ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white disabled:opacity-75 outline-none`}
                />
                <FieldError message={profileErrors.email?.message} />
              </div>

              <div>
                <label className="block text-gray-500 font-semibold mb-1">Phone / WhatsApp *</label>
                <PhoneField
                  name="phone"
                  control={profileControl}
                  disabled={!isEditing}
                  error={profileErrors.phone?.message}
                />
              </div>

              <div>
                <label className="block text-gray-500 font-semibold mb-1">Date of Birth</label>
                <input
                  type="date"
                  disabled={!isEditing}
                  {...registerProfile("dob")}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white disabled:opacity-75 outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-500 font-semibold mb-1">Gender</label>
                <select
                  disabled={!isEditing}
                  {...registerProfile("gender")}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white disabled:opacity-75 outline-none"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-500 font-semibold mb-1">Blood Group</label>
                <select
                  disabled={!isEditing}
                  {...registerProfile("bloodGroup")}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white disabled:opacity-75 outline-none"
                >
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-500 font-semibold mb-1">Height (cm)</label>
                <input
                  type="number"
                  min="30"
                  max="250"
                  disabled={!isEditing}
                  {...registerProfile("height", {
                    validate: (v) => {
                      const num = Number(v);
                      return (
                        (Number.isFinite(num) && num >= 30 && num <= 250) ||
                        VALIDATION_ERRORS.HEIGHT_RANGE
                      );
                    },
                  })}
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    profileErrors.height ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white disabled:opacity-75 outline-none`}
                />
                <FieldError message={profileErrors.height?.message} />
              </div>

              <div>
                <label className="block text-gray-500 font-semibold mb-1">Weight (kg)</label>
                <input
                  type="number"
                  min="2"
                  max="300"
                  disabled={!isEditing}
                  {...registerProfile("weight", {
                    validate: (v) => {
                      const num = Number(v);
                      return (
                        (Number.isFinite(num) && num >= 2 && num <= 300) ||
                        VALIDATION_ERRORS.WEIGHT_RANGE
                      );
                    },
                  })}
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    profileErrors.weight ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white disabled:opacity-75 outline-none`}
                />
                <FieldError message={profileErrors.weight?.message} />
              </div>

              <div>
                <label className="block text-gray-500 font-semibold mb-1">Emergency Contact</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.NAME_MAX}
                  disabled={!isEditing}
                  {...registerProfile("emergencyContact", {
                    maxLength: {
                      value: FIELD_LIMITS.NAME_MAX,
                      message: `Cannot exceed ${FIELD_LIMITS.NAME_MAX} characters`,
                    },
                  })}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white disabled:opacity-75 outline-none"
                />
                <FieldError message={profileErrors.emergencyContact?.message} />
              </div>
            </div>

            <div>
              <label className="block text-gray-500 font-semibold mb-1 text-xs sm:text-sm">
                Full Residential Address (for medicine delivery)
              </label>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.NOTES_MAX}
                disabled={!isEditing}
                {...registerProfile("address", {
                  maxLength: {
                    value: FIELD_LIMITS.NOTES_MAX,
                    message: VALIDATION_ERRORS.NOTES_MAX,
                  },
                })}
                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-xs sm:text-sm dark:text-white disabled:opacity-75 outline-none"
              />
              <FieldError message={profileErrors.address?.message} />
            </div>

            {isEditing && (
              <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-indigo-600/30 transition hover:scale-105 disabled:opacity-50"
                >
                  <FiCheck /> {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </form>
        )}

        {/* Tab 2: Homeopathic Case History */}
        {activeTab === "homeopathy" && (
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 sm:p-8 border border-gray-100 dark:border-gray-700 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <FaNotesMedical className="text-indigo-600" /> Homeopathic Constitutional Case Profile
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                In Classical Homeopathy, the patient's thermal reaction, food cravings, and family miasmatic history are crucial for finding the simillimum remedy.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
              {/* Thermal Preference */}
              <div className="p-5 rounded-2xl bg-indigo-50/50 dark:bg-gray-700/40 border border-indigo-100 dark:border-gray-600">
                <span className="font-bold text-gray-900 dark:text-white block mb-1">
                  🌡️ Thermal Reaction (Hot / Chilly Patient)
                </span>
                <p className="text-gray-600 dark:text-gray-300">
                  {profileData.thermalPreference || "Not recorded yet"}
                </p>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold block mt-2">
                  Helps doctor differentiate between remedies like Hepar Sulph (Chilly) vs Sulphur (Hot).
                </span>
              </div>

              {/* Known Allergies */}
              <div className="p-5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900">
                <span className="font-bold text-rose-900 dark:text-rose-200 block mb-1 flex items-center gap-1.5">
                  <FaAllergies /> Known Allergies & Sensitivities
                </span>
                <div className="flex flex-wrap gap-2 mt-2">
                  {profileData.allergies.length > 0 ? (
                    profileData.allergies.map((alg, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 rounded-full bg-white dark:bg-gray-800 text-rose-700 dark:text-rose-300 text-xs font-semibold shadow-sm border border-rose-200 dark:border-rose-800"
                      >
                        {alg}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      No allergies recorded in case file yet.
                    </span>
                  )}
                </div>
              </div>

              {/* Chronic Illnesses */}
              <div className="p-5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900">
                <span className="font-bold text-purple-900 dark:text-purple-200 block mb-1">
                  🩺 Chronic & Past Conditions
                </span>
                <div className="flex flex-wrap gap-2 mt-2">
                  {profileData.chronicConditions.length > 0 ? (
                    profileData.chronicConditions.map((cond, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 rounded-full bg-white dark:bg-gray-800 text-purple-700 dark:text-purple-300 text-xs font-semibold shadow-sm border border-purple-200 dark:border-purple-800"
                      >
                        {cond}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      No chronic conditions recorded yet.
                    </span>
                  )}
                </div>
              </div>

              {/* Family History */}
              <div className="p-5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900">
                <span className="font-bold text-amber-900 dark:text-amber-200 block mb-1">
                  🧬 Family Health History (Miasmatic Background)
                </span>
                <p className="text-gray-700 dark:text-gray-300">
                  {profileData.familyHistory || "Not recorded yet"}
                </p>
              </div>
            </div>

            {/* General Habits */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-gray-700 text-xs sm:text-sm">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900">
                <span className="font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  🥗 Diet & Cravings
                </span>
                <p className="text-gray-600 dark:text-gray-400">
                  {profileData.dietHabits || "Not recorded yet"}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900">
                <span className="font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  🌙 Sleep & Rest Patterns
                </span>
                <p className="text-gray-600 dark:text-gray-400">
                  {profileData.sleepQuality || "Not recorded yet"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Health Locker & Reports */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            {/* Upload Area */}
            <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                <FiUploadCloud className="text-indigo-600 text-xl" /> Upload New Medical Report or Condition Photo
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                Attach blood test reports, allergy panels, or close-up photos of your skin/hair condition. Dr. Rashi inspects these before consultations.
              </p>

              <form noValidate onSubmit={handleDocSubmit(onAddDocumentSubmit)} className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.TITLE_MAX}
                      placeholder="Document Title (e.g. Thyroid Panel Nov 2026)"
                      {...registerDoc("uploadTitle", {
                        required: VALIDATION_ERRORS.REQUIRED_DOC_TITLE,
                        minLength: {
                          value: FIELD_LIMITS.TITLE_MIN,
                          message: VALIDATION_ERRORS.DOC_TITLE_MIN,
                        },
                        maxLength: {
                          value: FIELD_LIMITS.TITLE_MAX,
                          message: VALIDATION_ERRORS.DOC_TITLE_MAX,
                        },
                        validate: (v) =>
                          v.trim().length >= FIELD_LIMITS.TITLE_MIN ||
                          VALIDATION_ERRORS.DOC_TITLE_MIN,
                      })}
                      className={`w-full px-4 py-2.5 rounded-xl border ${
                        docErrors.uploadTitle ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                      } bg-gray-50 dark:bg-gray-900 text-xs sm:text-sm dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
                    />
                    <FieldError message={docErrors.uploadTitle?.message} />
                  </div>

                  <select
                    {...registerDoc("uploadType")}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-xs sm:text-sm dark:text-white outline-none h-[42px]"
                  >
                    <option value="Lab Report (PDF)">Lab Report (PDF)</option>
                    <option value="Clinical Photo (JPG)">Condition Photo (JPG/PNG)</option>
                    <option value="Previous Prescription">Past Prescription</option>
                    <option value="Other Medical Record">Other Record</option>
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <div className="w-full sm:w-auto flex items-center gap-2">
                    <input
                      type="file"
                      id="medicalReportFile"
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                      className="text-xs text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 dark:file:bg-indigo-950 file:text-indigo-700 dark:file:text-indigo-300 hover:file:bg-indigo-100 cursor-pointer"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isUploading}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-600/30 transition hover:scale-105 disabled:opacity-50"
                  >
                    <FiPlus /> {isUploading ? "Uploading..." : "Save to Health Locker"}
                  </button>
                </div>
              </form>
            </div>

            {/* Document List */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Stored Documents ({documents.length})
              </h4>

              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-indigo-200 transition"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-xl font-bold flex-shrink-0">
                      <FiFileText />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 dark:text-white text-sm sm:text-base">
                          {doc.title}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-semibold">
                          {doc.type}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Uploaded on {doc.date} • {doc.size}
                      </p>
                      {doc.doctorNotes && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                          <strong>Doctor's Observation:</strong> {doc.doctorNotes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={() => {
                        if (doc.fileUrl) {
                          const targetUrl = doc.fileUrl.startsWith("http")
                            ? doc.fileUrl
                            : `${SERVER_ORIGIN}${doc.fileUrl}`;
                          window.open(targetUrl, "_blank");
                        } else {
                          toast.success(`Opening ${doc.title}...`);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                    >
                      <FiDownload /> View / Download
                    </button>
                    <button
                      onClick={() => handleDeleteDocument(doc.id)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                      title="Delete document"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientProfile;

