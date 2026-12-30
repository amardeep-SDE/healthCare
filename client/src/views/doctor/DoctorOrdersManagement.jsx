// src/views/doctor/DoctorOrdersManagement.jsx
import React, { useState, useMemo, useCallback } from "react";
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
import { formatCurrency } from "../../utils/formatters";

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
  const [medicineForm, setMedicineForm] = useState(INITIAL_MEDICINE_FORM);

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
    setMedicineForm(INITIAL_MEDICINE_FORM);
    setIsAddMedicineOpen(true);
  };

  const handleStartEditMedicine = (med) => {
    setEditingMedicineId(med.id);
    setMedicineForm({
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

  const handleAddMedicineSubmit = async (e) => {
    e.preventDefault();
    if (!medicineForm.name.trim() || !medicineForm.price) return;

    const payload = {
      name: medicineForm.name.trim(),
      category: medicineForm.category,
      price: Number(medicineForm.price),
      originalPrice: medicineForm.originalPrice ? Number(medicineForm.originalPrice) : undefined,
      stock: Number(medicineForm.stock || 0),
      inStock: Number(medicineForm.stock || 0) > 0,
      tag: medicineForm.tag.trim() || "Clinic Remedy",
      image: medicineForm.image.trim() || undefined,
      description: medicineForm.description.trim() || undefined,
    };

    if (editingMedicineId) {
      await updateMedicineMutation.mutateAsync({ id: editingMedicineId, ...payload });
    } else {
      await addMedicineMutation.mutateAsync(payload);
    }

    setMedicineForm(INITIAL_MEDICINE_FORM);
    setEditingMedicineId(null);
    setIsAddMedicineOpen(false);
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
            onSubmit={handleAddMedicineSubmit}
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
                  required
                  placeholder="e.g. Graphites 200CH Eczema Care Kit"
                  value={medicineForm.name}
                  onChange={(e) => setMedicineForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Category *
                </label>
                <select
                  value={medicineForm.category}
                  onChange={(e) => setMedicineForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none"
                >
                  {MEDICINE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Highlight Tag
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bestseller"
                  value={medicineForm.tag}
                  onChange={(e) => setMedicineForm((p) => ({ ...p, tag: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Selling Price (INR) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="350"
                  value={medicineForm.price}
                  onChange={(e) => setMedicineForm((p) => ({ ...p, price: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  MRP / Original Price (INR)
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="420"
                  value={medicineForm.originalPrice}
                  onChange={(e) => setMedicineForm((p) => ({ ...p, originalPrice: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Initial Stock Units
                </label>
                <input
                  type="number"
                  min="0"
                  value={medicineForm.stock}
                  onChange={(e) => setMedicineForm((p) => ({ ...p, stock: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={medicineForm.image}
                  onChange={(e) => setMedicineForm((p) => ({ ...p, image: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1 text-xs sm:text-sm">
                Clinical Indications & Dosage Notes
              </label>
              <textarea
                rows={2}
                placeholder="Safe constitutional dilution prepared with German/SBL mother tinctures..."
                value={medicineForm.description}
                onChange={(e) => setMedicineForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-xs sm:text-sm dark:text-white outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditingMedicineId(null);
                  setMedicineForm(INITIAL_MEDICINE_FORM);
                  setIsAddMedicineOpen(false);
                }}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-600 dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addMedicineMutation.isPending || updateMedicineMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md disabled:opacity-50"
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
                        {med.category} • {formatCurrency(med.price)} • Stock: {med.stock ?? 30}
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

