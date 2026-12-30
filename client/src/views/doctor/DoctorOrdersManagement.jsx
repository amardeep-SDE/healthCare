// src/views/doctor/DoctorOrdersManagement.jsx
import React, { useState, useMemo, useCallback } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import {
  FiPackage,
  FiTruck,
  FiCheckCircle,
  FiClock,
  FiSearch,
  FiMapPin,
  FiArrowRight,
  FiPlus,
  FiX,
  FiTrash2,
  FiEdit2,
} from "react-icons/fi";
import { FaPills, FaShippingFast } from "react-icons/fa";
import {
  useDoctorOrdersQuery,
  useUpdateOrderStatusMutation,
  useMedicinesQuery,
  useAddMedicineMutation,
  useUpdateMedicineMutation,
  useDeleteMedicineMutation,
} from "../../hooks/useAppointmentsQuery";
import { useDebounce } from "../../hooks/useDebounce";
import { Badge } from "../../components/common/Badge";
import { FieldError } from "../../components/common/FieldError";
import { FIELD_LIMITS, VALIDATION_ERRORS } from "../../utils/formValidation";
import { formatCurrency } from "../../utils/formatters";
import toast from "react-hot-toast";

const blockInvalidNumberKeys = (allowDecimal = false) => (e) => {
  const blocked = allowDecimal ? ["-", "+", "e", "E"] : ["-", "+", "e", "E", "."];
  if (blocked.includes(e.key)) {
    e.preventDefault();
  }
};

const MEDICINE_CATEGORIES = [
  "Care Kits",
  "Topical Creams",
  "Dilutions",
  "Syrups & Tonics",
  "Clinic Supplies",
  "Prescription Batch",
];

const INITIAL_MEDICINE_FORM = {
  name: "",
  category: "Care Kits",
  price: "",
  originalPrice: "",
  stock: "25",
  tag: "Dr. Rashi Special",
  image: "",
  description: "",
};

export const DoctorOrdersManagement = () => {
  const { data: orders = [], isLoading } = useDoctorOrdersQuery();
  const { data: medicines = [] } = useMedicinesQuery();
  const updateStatusMutation = useUpdateOrderStatusMutation();
  const addMedicineMutation = useAddMedicineMutation();
  const updateMedicineMutation = useUpdateMedicineMutation();
  const deleteMedicineMutation = useDeleteMedicineMutation();

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [filterStatus, setFilterStatus] = useState("All");
  const [isAddMedicineOpen, setIsAddMedicineOpen] = useState(false);
  const [editingMedicineId, setEditingMedicineId] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: INITIAL_MEDICINE_FORM,
  });

  const watchedPrice = watch("price");
  const watchedOriginalPrice = watch("originalPrice");

  const handleStatusChange = useCallback(
    (id, status) => {
      updateStatusMutation.mutate({ id, status });
    },
    [updateStatusMutation]
  );

  const handleOpenAddForm = () => {
    if (isAddMedicineOpen && !editingMedicineId) {
      setIsAddMedicineOpen(false);
      return;
    }
    setEditingMedicineId(null);
    reset(INITIAL_MEDICINE_FORM);
    setIsAddMedicineOpen(true);
  };

  const handleStartEditMedicine = (med) => {
    setEditingMedicineId(med.id);
    reset({
      name: med.name || "",
      category: med.category || "Care Kits",
      price: String(med.price ?? ""),
      originalPrice: med.originalPrice ? String(med.originalPrice) : "",
      stock: String(med.stock ?? 30),
      tag: med.tag || "Clinic Remedy",
      image: med.image || "",
      description: med.description || "",
    });
    setIsAddMedicineOpen(true);
  };

  const handleToggleStock = (med) => {
    const currentlyInStock = med.inStock !== false && Number(med.stock ?? 30) > 0;
    updateMedicineMutation.mutate({
      id: med.id,
      inStock: !currentlyInStock,
    });
  };

  const onSubmitMedicine = async (values) => {
    const sellingNum = Math.round(Number(values.price));
    const mrpNum =
      values.originalPrice !== "" ? Math.round(Number(values.originalPrice)) : sellingNum;
    const stockNum = values.stock === "" ? 0 : Math.floor(Number(values.stock));

    const payload = {
      name: values.name.trim(),
      category: values.category,
      price: sellingNum,
      originalPrice: mrpNum,
      stock: stockNum,
      inStock: stockNum > 0,
      tag: values.tag.trim() || "Clinic Remedy",
      image: values.image.trim() || undefined,
      description: values.description.trim() || undefined,
    };

    if (editingMedicineId) {
      await updateMedicineMutation.mutateAsync({ id: editingMedicineId, ...payload });
    } else {
      await addMedicineMutation.mutateAsync(payload);
    }

    reset(INITIAL_MEDICINE_FORM);
    setEditingMedicineId(null);
    setIsAddMedicineOpen(false);
  };

  const discountPreview = useMemo(() => {
    const selling = Number(watchedPrice);
    const hasPrice = watchedPrice !== "" && Number.isFinite(selling) && selling >= 1;
    if (!hasPrice) {
      return { hasPrice: false, effectiveMrp: 0, selling: 0, discountAmount: 0, discountPercent: 0 };
    }
    const hasMrp = watchedOriginalPrice !== "" && Number.isFinite(Number(watchedOriginalPrice));
    const mrp = hasMrp ? Number(watchedOriginalPrice) : selling;
    const discountAmount = Math.max(0, Math.round(mrp - selling));
    const discountPercent =
      mrp > 0 && discountAmount > 0 ? Math.round((discountAmount / mrp) * 100) : 0;

    return { hasPrice: true, effectiveMrp: mrp, selling, discountAmount, discountPercent };
  }, [watchedPrice, watchedOriginalPrice]);

  const handleApplyQuickDiscount = (percent) => {
    const currentSelling = Number(watchedPrice);
    const currentMrp = Number(watchedOriginalPrice);

    if (Number.isFinite(currentMrp) && currentMrp >= 1) {
      const nextSelling = Math.max(1, Math.round(currentMrp * (1 - percent / 100)));
      setValue("price", String(nextSelling), { shouldValidate: true, shouldDirty: true });
      trigger("originalPrice");
      return;
    }
    if (Number.isFinite(currentSelling) && currentSelling >= 1) {
      if (percent === 0) {
        setValue("originalPrice", String(Math.round(currentSelling)), {
          shouldValidate: true,
          shouldDirty: true,
        });
      } else {
        const computedMrp = Math.round(currentSelling / (1 - percent / 100));
        setValue("originalPrice", String(computedMrp), {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      return;
    }
    toast.error("Enter MRP or Selling Price first to apply discount.");
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus =
        filterStatus === "All" || o.status.toLowerCase() === filterStatus.toLowerCase();

      const query = debouncedSearch.toLowerCase();
      const matchesSearch =
        !debouncedSearch ||
        o.id.toLowerCase().includes(query) ||
        o.trackingId?.toLowerCase().includes(query) ||
        o.deliveryAddress?.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, filterStatus, debouncedSearch]);

  return (
    <div className="min-h-screen bg-gray-50/70 dark:bg-gray-950 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Banner */}
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-700 text-white rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold mb-3">
              <FaPills /> Dispensary Orders & Fulfillment Center
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold">
              Medicine Orders & Logistics Management
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200 mt-2 max-w-xl">
              Track custom homeopathic formulations, pack clinic remedies, generate courier tracking numbers, and update delivery status for patient orders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
              <span className="text-xs text-indigo-200 block font-semibold">Active Orders</span>
              <span className="text-3xl font-black text-white">{orders.length}</span>
              <span className="text-[11px] text-emerald-300 block">
                {medicines.length} Remedies in Stock
              </span>
            </div>

            <button
              type="button"
              onClick={handleOpenAddForm}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-600/30 transition hover:scale-105"
            >
              {isAddMedicineOpen && !editingMedicineId ? <FiX /> : <FiPlus />}
              {isAddMedicineOpen && !editingMedicineId ? "Close Inventory Form" : "Add Remedy to Dispensary"}
            </button>
          </div>
        </div>

        {/* Doctor Dispensary Inventory Form (POST / PATCH /api/medicines) */}
        {isAddMedicineOpen && (
          <form
            noValidate
            onSubmit={handleSubmit(onSubmitMedicine)}
            className="bg-white dark:bg-gray-800 p-6 sm:p-7 rounded-3xl border border-indigo-100 dark:border-gray-700 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                  <FaPills className="text-indigo-600" />{" "}
                  {editingMedicineId ? "Edit Dispensary Remedy" : "Add New Homeopathic Remedy to Store"}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {editingMedicineId
                    ? "Update price, stock count, or description for this live remedy."
                    : "Added remedies appear immediately in the live Patient Dispensary catalog."}
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                Catalog: {medicines.length} Items
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
              <div className="sm:col-span-2">
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Remedy / Kit Name *
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.TITLE_MAX}
                  placeholder="e.g. Graphites 200CH Eczema Care Kit"
                  {...register("name", {
                    required: VALIDATION_ERRORS.REQUIRED_REMEDY_NAME,
                    minLength: {
                      value: FIELD_LIMITS.NAME_MIN,
                      message: VALIDATION_ERRORS.NAME_MIN,
                    },
                    maxLength: {
                      value: FIELD_LIMITS.TITLE_MAX,
                      message: VALIDATION_ERRORS.REMEDY_NAME_MAX,
                    },
                    validate: (val) =>
                      val.trim().length >= FIELD_LIMITS.NAME_MIN || VALIDATION_ERRORS.NAME_MIN,
                  })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    errors.name ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
                />
                <FieldError message={errors.name?.message} />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Category *
                </label>
                <select
                  {...register("category", { required: "Category is required." })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none"
                >
                  {MEDICINE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.category?.message} />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Highlight Tag
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.TAG_MAX}
                  placeholder="e.g. Bestseller"
                  {...register("tag", {
                    maxLength: {
                      value: FIELD_LIMITS.TAG_MAX,
                      message: `Tag cannot exceed ${FIELD_LIMITS.TAG_MAX} characters.`,
                    },
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none"
                />
                <FieldError message={errors.tag?.message} />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Selling Price (INR) *
                </label>
                <input
                  type="number"
                  min={FIELD_LIMITS.PRICE_MIN}
                  max={FIELD_LIMITS.PRICE_MAX}
                  step="1"
                  onKeyDown={blockInvalidNumberKeys(false)}
                  placeholder="350"
                  {...register("price", {
                    required: VALIDATION_ERRORS.REQUIRED_PRICE,
                    onChange: () => {
                      trigger("originalPrice");
                    },
                    validate: (val) => {
                      const num = Number(val);
                      if (!Number.isFinite(num) || num < FIELD_LIMITS.PRICE_MIN) {
                        return VALIDATION_ERRORS.PRICE_MIN;
                      }
                      if (!Number.isInteger(num)) {
                        return VALIDATION_ERRORS.PRICE_INTEGER;
                      }
                      if (num > FIELD_LIMITS.PRICE_MAX) {
                        return VALIDATION_ERRORS.PRICE_MAX;
                      }
                      return true;
                    },
                  })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    errors.price ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
                />
                <FieldError message={errors.price?.message} />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  MRP / Actual Price (INR)
                </label>
                <input
                  type="number"
                  min={FIELD_LIMITS.PRICE_MIN}
                  max={FIELD_LIMITS.PRICE_MAX}
                  step="1"
                  onKeyDown={blockInvalidNumberKeys(false)}
                  placeholder="420"
                  {...register("originalPrice", {
                    validate: (val) => {
                      if (val === "" || val === null || val === undefined) return true;
                      const mrp = Number(val);
                      if (!Number.isFinite(mrp) || mrp < FIELD_LIMITS.PRICE_MIN) {
                        return VALIDATION_ERRORS.MRP_MIN;
                      }
                      if (mrp > FIELD_LIMITS.PRICE_MAX) {
                        return VALIDATION_ERRORS.PRICE_MAX;
                      }
                      const selling = Number(watchedPrice);
                      if (watchedPrice !== "" && Number.isFinite(selling) && mrp < selling) {
                        return VALIDATION_ERRORS.MRP_BELOW_SELLING(mrp, selling);
                      }
                      return true;
                    },
                  })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    errors.originalPrice ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
                />
                <FieldError message={errors.originalPrice?.message} />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Initial Stock Units
                </label>
                <input
                  type="number"
                  min={FIELD_LIMITS.STOCK_MIN}
                  max={FIELD_LIMITS.STOCK_MAX}
                  step="1"
                  onKeyDown={blockInvalidNumberKeys(false)}
                  {...register("stock", {
                    validate: (val) => {
                      if (val === "" || val === null || val === undefined) return true;
                      const num = Number(val);
                      if (
                        !Number.isFinite(num) ||
                        !Number.isInteger(num) ||
                        num < FIELD_LIMITS.STOCK_MIN ||
                        num > FIELD_LIMITS.STOCK_MAX
                      ) {
                        return VALIDATION_ERRORS.STOCK_INVALID;
                      }
                      return true;
                    },
                  })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    errors.stock ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
                />
                <FieldError message={errors.stock?.message} />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  maxLength={FIELD_LIMITS.URL_MAX}
                  placeholder="https://..."
                  {...register("image", {
                    maxLength: {
                      value: FIELD_LIMITS.URL_MAX,
                      message: VALIDATION_ERRORS.URL_MAX,
                    },
                    validate: (val) =>
                      !val?.trim() ||
                      /^https?:\/\/.+/i.test(val.trim()) ||
                      VALIDATION_ERRORS.INVALID_URL,
                  })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    errors.image ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                  } bg-gray-50 dark:bg-gray-900 dark:text-white outline-none`}
                />
                <FieldError message={errors.image?.message} />
              </div>
            </div>

            {/* Live Pricing & Discount Summary Bar */}
            <div className="p-3.5 rounded-2xl border bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/60 text-gray-700 dark:text-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                {discountPreview.hasPrice ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">
                      MRP: <strong>{formatCurrency(discountPreview.effectiveMrp)}</strong>
                    </span>
                    <span>•</span>
                    <span className="font-semibold">
                      Selling: <strong>{formatCurrency(discountPreview.selling)}</strong>
                    </span>
                    <span>•</span>
                    {discountPreview.discountAmount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">
                        Discount: {formatCurrency(discountPreview.discountAmount)} ({discountPreview.discountPercent}% OFF)
                      </span>
                    ) : (
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        No discount (Selling at MRP)
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-gray-500 dark:text-gray-400">
                    Enter Selling Price & MRP (MRP must be ≥ Selling Price) or click a quick discount:
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                  Quick Discount:
                </span>
                {[0, 10, 15, 20].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleApplyQuickDiscount(pct)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-[11px] font-bold hover:border-indigo-500 hover:text-indigo-600 transition"
                  >
                    {pct === 0 ? "No Disc" : `${pct}% OFF`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1 text-xs sm:text-sm">
                Clinical Indications & Dosage Notes
              </label>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.NOTES_MAX}
                placeholder="Safe constitutional dilution prepared with German/SBL mother tinctures..."
                {...register("description", {
                  maxLength: {
                    value: FIELD_LIMITS.NOTES_MAX,
                    message: VALIDATION_ERRORS.NOTES_MAX,
                  },
                })}
                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-xs sm:text-sm dark:text-white outline-none"
              />
              <FieldError message={errors.description?.message} />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditingMedicineId(null);
                  reset(INITIAL_MEDICINE_FORM);
                  setIsAddMedicineOpen(false);
                }}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-600 dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  addMedicineMutation.isPending ||
                  updateMedicineMutation.isPending
                }
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiPlus />
                {editingMedicineId
                  ? updateMedicineMutation.isPending
                    ? "Saving Changes..."
                    : "Save Changes"
                  : addMedicineMutation.isPending
                    ? "Adding Remedy..."
                    : "Publish to Dispensary"}
              </button>
            </div>
          </form>
        )}

        {/* Active Dispensary Inventory List (Admin Manage / Edit / Stock / Delete) */}
        {medicines.length > 0 && (
          <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <FaPills className="text-indigo-600" /> Published Dispensary Catalog ({medicines.length})
              </h3>
              <span className="text-[11px] text-gray-400">Edit price, stock, or delete</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {medicines.map((med) => {
                const isAvailable = med.inStock !== false && Number(med.stock ?? 30) > 0;
                return (
                  <div
                    key={med.id}
                    className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-900/70 border border-gray-100 dark:border-gray-700 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                        {med.name}
                      </p>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                        {med.category} • {formatCurrency(med.price)}
                        {Number(med.originalPrice) > Number(med.price) && (
                          <span className="ml-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                            (MRP {formatCurrency(med.originalPrice)} •{" "}
                            {Math.round(((med.originalPrice - med.price) / med.originalPrice) * 100)}% OFF)
                          </span>
                        )}{" "}
                        • Stock: {med.stock ?? 30}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleStock(med)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                          isAvailable
                            ? "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                        }`}
                        title="Toggle stock availability"
                      >
                        {isAvailable ? "In Stock" : "Out"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEditMedicine(med)}
                        className="p-2 rounded-xl text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition"
                        title="Edit remedy"
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${med.name}" from Dispensary?`)) {
                            deleteMedicineMutation.mutate(med.id);
                          }
                        }}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                        title="Delete remedy"
                      >
                        <FiTrash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Filter & Search Toolbar */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 w-full md:w-auto">
            {["All", "Dispensed", "In Transit", "Delivered"].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  filterStatus === st
                    ? "bg-indigo-600 text-white shadow"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              placeholder="Search by Order ID or Tracking AWB..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs bg-gray-50 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Orders List */}
        {isLoading ? (
          <div className="min-h-[250px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-12 text-center border border-gray-100 dark:border-gray-700">
            <p className="text-gray-500 font-semibold">No dispensary orders found matching this filter.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700 gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                        {ord.id}
                      </span>
                      <Badge status={ord.status} />
                      <span className="text-xs px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                        {ord.paymentStatus} via {ord.paymentMethod}
                      </span>
                    </div>
                    <span className="text-xs text-gray-400 block mt-1">
                      Ordered on {ord.date} • Courier AWB: <strong className="font-mono">{ord.trackingId}</strong>
                    </span>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-xs text-gray-400 block">Total Amount</span>
                    <span className="text-xl font-black text-gray-900 dark:text-white">
                      {formatCurrency(ord.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-400 font-bold uppercase tracking-wider block mb-1">
                      Items to Pack & Dispense:
                    </span>
                    <div className="space-y-1">
                      {ord.items?.map((item, i) => (
                        <div key={i} className="flex justify-between font-medium text-gray-800 dark:text-gray-200">
                          <span>{item.name}</span>
                          <span className="text-indigo-600 font-bold">Qty: {item.quantity || 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700/40 p-3 rounded-xl border border-gray-100 dark:border-gray-600">
                    <span className="text-gray-400 font-bold uppercase tracking-wider block mb-1 flex items-center gap-1">
                      <FiMapPin /> Shipping Address:
                    </span>
                    <p className="text-gray-700 dark:text-gray-300">{ord.deliveryAddress}</p>
                  </div>
                </div>

                {/* Status Change Controls for Super Admin Doctor */}
                <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-gray-500">
                    Update Dispatch Workflow:
                  </span>

                  <div className="flex items-center gap-2">
                    {ord.status !== "Dispensed" && (
                      <button
                        onClick={() => handleStatusChange(ord.id, "Dispensed")}
                        className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-700 dark:text-amber-300 text-xs font-bold hover:bg-amber-50"
                      >
                        Mark Dispensed
                      </button>
                    )}
                    {ord.status !== "In Transit" && (
                      <button
                        onClick={() => handleStatusChange(ord.id, "In Transit")}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold shadow hover:bg-blue-700"
                      >
                        Ship via Courier
                      </button>
                    )}
                    {ord.status !== "Delivered" && (
                      <button
                        onClick={() => handleStatusChange(ord.id, "Delivered")}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow hover:bg-emerald-700"
                      >
                        ✓ Mark Delivered
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorOrdersManagement;

