// src/services/api.js
import { getAuthHeaders, isPlaceholderToken } from "../store/useAuthStore";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Local storage helper with fallbacks
const getStoredData = (key, fallback) => {
  const data = localStorage.getItem(key);
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      // fallback
    }
  }
  return fallback;
};

const setStoredData = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const api = {
  // ==========================================
  // 1. Appointments API
  // ==========================================
  async fetchAppointments() {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/appointments`, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error("Server response not ok");
      const data = await res.json();
      if (Array.isArray(data)) {
        // Map _id and appointmentCode to id for frontend compatibility
        const formatted = data.map((a) => ({
          ...a,
          id: a.appointmentCode || a._id,
        }));
        setStoredData("hp_appointments_api", formatted);
        return formatted;
      }
    } catch (err) {
      console.warn("⚠️ API offline or unreachable, using local cache fallback:", err.message);
    }
    return getStoredData("hp_appointments_api", []);
  },

  async fetchBookedSlots(date) {
    if (!date) return [];
    try {
      const res = await fetch(
        `${API_BASE_URL}/appointments/booked-slots?date=${encodeURIComponent(date)}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data.bookedSlots) ? data.bookedSlots : [];
      }
    } catch (err) {
      console.warn("⚠️ Booked slots fetch skipped:", err.message);
    }
    return [];
  },

  async bookAppointment(newApp) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/appointments`, {
        method: "POST",
        headers,
        body: JSON.stringify(newApp),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const created = {
          ...data,
          id: data.appointmentCode || data._id,
        };
        const existing = getStoredData("hp_appointments_api", []);
        setStoredData("hp_appointments_api", [created, ...existing]);
        return created;
      }
      if (res.status >= 400 && res.status < 500) {
        throw new Error(data.message || "Unable to confirm appointment booking.");
      }
    } catch (err) {
      if (
        err.name !== "TypeError" &&
        err.name !== "TimeoutError" &&
        err.name !== "AbortError"
      ) {
        throw err;
      }
      console.warn("⚠️ Booking via local fallback:", err.message);
    }

    // Local fallback only when server is unreachable
    const existing = getStoredData("hp_appointments_api", []);
    const created = {
      id: `DRR-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      status: "Confirmed",
      paymentStatus: "Paid",
      meetingLink: newApp.mode?.includes("Online")
        ? `https://meet.google.com/hpc-${Math.random().toString(36).substring(2, 7)}`
        : null,
      prescriptionGiven: false,
      ...newApp,
    };
    const updated = [created, ...existing];
    setStoredData("hp_appointments_api", updated);
    return created;
  },

  async updateAppointmentStatus({ id, status }) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/appointments/${id}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const updatedDoc = await res.json();
        const existing = getStoredData("hp_appointments_api", []);
        const updated = existing.map((app) =>
          app.id === id || app._id === id ? { ...app, status } : app
        );
        setStoredData("hp_appointments_api", updated);
        return updatedDoc;
      }
    } catch (err) {
      console.warn("⚠️ Status update via local fallback:", err.message);
    }

    const existing = getStoredData("hp_appointments_api", []);
    const updated = existing.map((app) =>
      app.id === id ? { ...app, status } : app
    );
    setStoredData("hp_appointments_api", updated);
    return { id, status };
  },

  // ==========================================
  // 2. Prescriptions API
  // ==========================================
  async fetchPrescriptions() {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/prescriptions`, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error("Server response not ok");
      const data = await res.json();
      if (Array.isArray(data)) {
        const formatted = data.map((rx) => ({
          ...rx,
          id: rx.rxCode || rx._id,
        }));
        setStoredData("hp_prescriptions_api", formatted);
        return formatted;
      }
    } catch (err) {
      console.warn("⚠️ Prescriptions offline fallback:", err.message);
    }
    return getStoredData("hp_prescriptions_api", []);
  },

  async addPrescription(prescription) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/prescriptions`, {
        method: "POST",
        headers,
        body: JSON.stringify(prescription),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const saved = await res.json();
        const created = {
          ...saved,
          id: saved.rxCode || saved._id,
          date: saved.createdAt ? saved.createdAt.split("T")[0] : new Date().toISOString().split("T")[0],
        };
        const existing = getStoredData("hp_prescriptions_api", []);
        setStoredData("hp_prescriptions_api", [created, ...existing]);
        return created;
      }
    } catch (err) {
      console.warn("⚠️ Prescription creation via local fallback:", err.message);
    }

    const existing = getStoredData("hp_prescriptions_api", []);
    const created = {
      id: `RX-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      date: new Date().toISOString().split("T")[0],
      doctor: "Dr. Rashi Shrivastava",
      ...prescription,
    };
    const updated = [created, ...existing];
    setStoredData("hp_prescriptions_api", updated);
    return created;
  },

  // ==========================================
  // 3. Patient Health Tracing & Case
  // ==========================================
  async fetchPatientTracing() {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/patients`, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        const patientCase = Array.isArray(data.patients) ? data.patients[0] || null : null;
        if (patientCase) {
          setStoredData("hp_patient_tracing_api", patientCase);
        }
        return patientCase;
      }
    } catch (err) {
      console.warn("⚠️ Patient tracing offline fallback:", err.message);
    }
    return getStoredData("hp_patient_tracing_api", null);
  },

  async updateSymptomSeverity({ index, severity, patientId }) {
    try {
      if (patientId) {
        const headers = await getAuthHeaders({ "Content-Type": "application/json" });
        const res = await fetch(`${API_BASE_URL}/patients/${patientId}/symptoms`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ symptomIndex: index, severity }),
          signal: AbortSignal.timeout(3000),
        });
        if (res.ok) {
          const updated = await res.json();
          setStoredData("hp_patient_tracing_api", updated);
          return updated;
        }
      }
    } catch (err) {
      console.warn("⚠️ Update symptom via local fallback:", err.message);
    }

    const tracing = getStoredData("hp_patient_tracing_api", null);
    if (!tracing || !Array.isArray(tracing.symptomTracker)) return tracing;
    const updatedSymptoms = [...tracing.symptomTracker];
    if (updatedSymptoms[index]) {
      updatedSymptoms[index].currentSeverity = severity;
    }

    const totalInitial = updatedSymptoms.reduce((acc, s) => acc + s.initialSeverity, 0);
    const totalCurrent = updatedSymptoms.reduce((acc, s) => acc + s.currentSeverity, 0);
    const improvement = Math.round(((totalInitial - totalCurrent) / totalInitial) * 100);

    const updatedTracing = {
      ...tracing,
      symptomTracker: updatedSymptoms,
      overallImprovement: Math.max(0, Math.min(100, improvement)),
    };
    setStoredData("hp_patient_tracing_api", updatedTracing);
    return updatedTracing;
  },

  // ==========================================
  // 4. Medicines Catalog
  // ==========================================
  async fetchMedicines() {
    try {
      const res = await fetch(`${API_BASE_URL}/medicines`, {
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const mapped = data.map((m) => ({
            ...m,
            id: m._id || m.id,
          }));
          setStoredData("hp_medicines_api", mapped);
          return mapped;
        }
      }
    } catch (err) {
      console.warn("⚠️ Medicines offline fallback:", err.message);
    }
    return getStoredData("hp_medicines_api", []);
  },

  async addMedicine(medicineData) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/medicines`, {
        method: "POST",
        headers,
        body: JSON.stringify(medicineData),
        signal: AbortSignal.timeout(5000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const created = { ...data, id: data._id || data.id };
        const existing = getStoredData("hp_medicines_api", []);
        setStoredData("hp_medicines_api", [created, ...existing]);
        return created;
      }
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        throw new Error(data.message || "Unable to add remedy");
      }
    } catch (err) {
      if (err.message?.includes("required") || err.message?.includes("Doctor") || err.message?.includes("authorized")) {
        throw err;
      }
      console.warn("⚠️ Add medicine offline fallback:", err.message);
    }

    const existing = getStoredData("hp_medicines_api", []);
    const created = {
      id: `MED-${Math.floor(100 + Math.random() * 900)}`,
      inStock: Number(medicineData.stock ?? 30) > 0,
      image:
        medicineData.image ||
        "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80",
      ...medicineData,
    };
    setStoredData("hp_medicines_api", [created, ...existing]);
    return created;
  },

  async deleteMedicine(id) {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/medicines/${id}`, {
        method: "DELETE",
        headers,
        signal: AbortSignal.timeout(5000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const existing = getStoredData("hp_medicines_api", []);
        setStoredData(
          "hp_medicines_api",
          existing.filter((m) => (m._id || m.id) !== id)
        );
        return data;
      }
      if (res.status === 401 || res.status === 403 || res.status === 404) {
        throw new Error(data.message || "Unable to remove remedy");
      }
    } catch (err) {
      if (err.message?.includes("Doctor") || err.message?.includes("authorized") || err.message?.includes("not found")) {
        throw err;
      }
      console.warn("⚠️ Delete medicine offline fallback:", err.message);
    }

    const existing = getStoredData("hp_medicines_api", []);
    setStoredData(
      "hp_medicines_api",
      existing.filter((m) => (m._id || m.id) !== id)
    );
    return { id };
  },

  async updateMedicine({ id, ...updates }) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/medicines/${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(updates),
        signal: AbortSignal.timeout(5000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const updated = { ...data, id: data._id || data.id };
        const existing = getStoredData("hp_medicines_api", []);
        setStoredData(
          "hp_medicines_api",
          existing.map((m) => ((m._id || m.id) === id ? updated : m))
        );
        return updated;
      }
      if (res.status >= 400 && res.status < 500) {
        throw new Error(data.message || "Unable to update remedy");
      }
    } catch (err) {
      if (
        err.name !== "TypeError" &&
        err.name !== "TimeoutError" &&
        err.name !== "AbortError"
      ) {
        throw err;
      }
      console.warn("⚠️ Update medicine offline fallback:", err.message);
    }

    const existing = getStoredData("hp_medicines_api", []);
    const nextList = existing.map((m) => ((m._id || m.id) === id ? { ...m, ...updates } : m));
    setStoredData("hp_medicines_api", nextList);
    return { id, ...updates };
  },

  // ==========================================
  // 5. Patients Directory (For Dr. Rashi's EMR / 1000+ Patients)
  // ==========================================
  async fetchPatientsDirectory(search = "", status = "All") {
    try {
      let query = `${API_BASE_URL}/patients?limit=50`;
      if (search) query += `&search=${encodeURIComponent(search)}`;
      if (status && status !== "All") query += `&status=${encodeURIComponent(status)}`;

      const headers = await getAuthHeaders();
      const res = await fetch(query, { headers, signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.patients)) {
          const formatted = data.patients.map((p) => ({
            ...p,
            id: p._id || p.id,
          }));
          setStoredData("hp_patients_directory_api", formatted);
          return formatted;
        }
      }
    } catch (err) {
      console.warn("⚠️ Patients directory offline fallback:", err.message);
    }
    return getStoredData("hp_patients_directory_api", []);
  },

  async createPatientCase(caseData) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/patients`, {
        method: "POST",
        headers,
        body: JSON.stringify(caseData),
        signal: AbortSignal.timeout(6000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const created = { ...data, id: data._id || data.id };
        const existing = getStoredData("hp_patients_directory_api", []);
        setStoredData("hp_patients_directory_api", [created, ...existing]);
        return created;
      }
      if (res.status >= 400 && res.status < 500) {
        throw new Error(data.message || "Unable to create patient case");
      }
    } catch (err) {
      if (
        err.name !== "TypeError" &&
        err.name !== "TimeoutError" &&
        err.name !== "AbortError"
      ) {
        throw err;
      }
      console.warn("⚠️ Create patient case offline fallback:", err.message);
    }

    const created = {
      id: `CASE-${Math.floor(100 + Math.random() * 900)}`,
      name: caseData.patientName,
      patientName: caseData.patientName,
      phone: caseData.patientPhone,
      patientPhone: caseData.patientPhone,
      condition: caseData.primaryCondition,
      primaryCondition: caseData.primaryCondition,
      improvementScore: 0,
      overallImprovement: 0,
      treatmentStatus: caseData.treatmentStatus || "Active Treatment",
      currentRemedy: caseData.currentRemedy || "Pending Assessment",
      doctorNotes: caseData.doctorNotes || "",
      gender: "Unspecified",
      age: "—",
      bloodGroup: "—",
      city: "Prayagraj / Online",
      totalVisits: 1,
      nextFollowUp: "As advised by Dr. Rashi",
      registeredDate: new Date().toISOString().split("T")[0],
    };
    const existing = getStoredData("hp_patients_directory_api", []);
    setStoredData("hp_patients_directory_api", [created, ...existing]);
    return created;
  },

  async updatePatientNote({ id, doctorNote }) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/patients/${id}/notes`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ doctorNotes: doctorNote }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const updated = await res.json();
        const patients = getStoredData("hp_patients_directory_api", []);
        const mapped = patients.map((p) =>
          p.id === id || p._id === id ? { ...p, doctorNotes: doctorNote } : p
        );
        setStoredData("hp_patients_directory_api", mapped);
        return updated;
      }
    } catch (err) {
      console.warn("⚠️ Note update via local fallback:", err.message);
    }

    const patients = getStoredData("hp_patients_directory_api", []);
    const updated = patients.map((p) =>
      p.id === id ? { ...p, doctorNotes: doctorNote } : p
    );
    setStoredData("hp_patients_directory_api", updated);
    return { id, doctorNote };
  },

  // ==========================================
  // 6. Dispensary Orders
  // ==========================================
  async fetchDoctorOrders() {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/orders/all`, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const formatted = data.map((o) => ({
            ...o,
            id: o.orderCode || o._id,
            date: o.date || o.createdAt?.split("T")[0] || "",
          }));
          setStoredData("hp_orders", formatted);
          return formatted;
        }
      }
    } catch (err) {
      console.warn("⚠️ Doctor orders offline fallback:", err.message);
    }
    return getStoredData("hp_orders", []);
  },

  async fetchMyOrders() {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/orders`, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const formatted = data.map((o) => ({
            ...o,
            id: o.orderCode || o._id,
            date: o.date || o.createdAt?.split("T")[0] || "",
          }));
          setStoredData("hp_orders", formatted);
          return formatted;
        }
      }
    } catch (err) {
      console.warn("⚠️ Patient orders offline fallback:", err.message);
    }
    return getStoredData("hp_orders", []);
  },

  async updateOrderStatus({ id, status }) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/orders/${id}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const updatedDoc = await res.json();
        const orders = getStoredData("hp_orders", []);
        const mapped = orders.map((o) =>
          o.id === id || o._id === id || o.orderCode === id ? { ...o, status } : o
        );
        setStoredData("hp_orders", mapped);
        return updatedDoc;
      }
    } catch (err) {
      console.warn("⚠️ Order status update via local fallback:", err.message);
    }

    const orders = getStoredData("hp_orders", []);
    const updated = orders.map((o) => (o.id === id ? { ...o, status } : o));
    setStoredData("hp_orders", updated);
    return { id, status };
  },

  // ==========================================
  // 7. Consultation Room In-Call Chat API
  // ==========================================
  async fetchChatMessages(appointmentCode) {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/chat/${appointmentCode}`, {
        headers,
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const messages = await res.json();
        return Array.isArray(messages) ? messages : [];
      }
    } catch (err) {
      console.warn("⚠️ Chat fetch offline fallback:", err.message);
    }
    return null;
  },

  async sendChatMessage(msgData) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify(msgData),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.warn("⚠️ Chat send offline fallback:", err.message);
    }
    return msgData;
  },

  // ==========================================
  // 8. Razorpay Payment Gateway & Orders API
  // ==========================================
  async validateCoupon({ code, amount }) {
    const normalized = String(code || "").trim().toUpperCase();
    try {
      const res = await fetch(`${API_BASE_URL}/payments/validate-coupon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalized, amount }),
        signal: AbortSignal.timeout(4000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      if (res.status === 400) return { valid: false, ...data };
    } catch (err) {
      console.warn("⚠️ Coupon API offline, using local rule fallback:", err.message);
    }

    // Offline fallback rules
    const fallbackRules = {
      CARE50: { type: "flat", value: 50, minAmount: 199, label: "₹50 Off" },
      FIRST20: { type: "percent", value: 20, maxDiscount: 150, minAmount: 150, label: "20% Off" },
      RASHI25: { type: "flat", value: 25, minAmount: 100, label: "₹25 Off" },
    };
    const rule = fallbackRules[normalized];
    if (!rule) return { valid: false, message: `Invalid coupon "${normalized}". Try CARE50 or FIRST20.` };
    if (amount < rule.minAmount) return { valid: false, message: `Minimum ₹${rule.minAmount} required.` };

    const raw = rule.type === "percent" ? Math.round((amount * rule.value) / 100) : rule.value;
    const capped = rule.maxDiscount ? Math.min(raw, rule.maxDiscount) : raw;
    const discount = Math.min(capped, Math.max(0, amount - 1));
    return {
      valid: true,
      code: normalized,
      discount,
      finalAmount: Math.max(1, amount - discount),
      label: rule.label,
      message: `${normalized} applied! You saved ₹${discount}.`,
    };
  },

  async createPaymentOrder({ amount, receipt, notes = {}, couponCode = null }) {
    try {
      const res = await fetch(`${API_BASE_URL}/payments/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, receipt, notes, couponCode }),
        signal: AbortSignal.timeout(6000),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 503) {
        return { configured: false, message: data.message };
      }
      if (!res.ok) {
        throw new Error(data.message || "Failed to initialize payment order");
      }
      return { configured: true, ...data };
    } catch (err) {
      if (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError") {
        return { configured: false, offline: true, message: err.message };
      }
      throw err;
    }
  },

  async verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
    const res = await fetch(`${API_BASE_URL}/payments/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ razorpay_order_id, razorpay_payment_id, razorpay_signature }),
      signal: AbortSignal.timeout(6000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.verified) {
      throw new Error(data.message || "Payment signature verification failed");
    }
    return data;
  },

  async placeOrder(orderPayload) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify(orderPayload),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const saved = await res.json();
        return {
          ...saved,
          id: saved.orderCode || saved._id,
        };
      }
      const errData = await res.json().catch(() => ({}));
      if (res.status >= 400 && res.status < 500) {
        throw new Error(errData.message || "Order verification failed");
      }
    } catch (err) {
      if (
        err.name !== "TypeError" &&
        err.name !== "TimeoutError" &&
        err.name !== "AbortError"
      ) {
        throw err;
      }
      console.warn("⚠️ Order placement offline fallback:", err.message);
    }
    return null;
  },

  // ==========================================
  // 9. Rashi Care AI Chatbot API
  // ==========================================
  async askClinicAi({ message, history = [], language = "en" }) {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, language }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.warn("⚠️ AI backend unreachable, using local clinic assistant:", err.message);
    }

    const lower = String(message || "").toLowerCase();
    const isHi = language?.startsWith("hi");

    if (/(fee|cost|200|coupon|discount|care50|first20)/i.test(lower)) {
      return {
        reply: isHi
          ? "डॉ. राशी का परामर्श शुल्क **₹200** है (30 मिनट केस मूल्यांकन + डिजिटल पर्चा PDF + 7-दिन फ्री फॉलो-अप)। चेकआउट पर **CARE50** या **FIRST20** कूपन लगाएं!"
          : "Dr. Rashi's consultation fee is **₹200** (includes 30-min evaluation, Rx PDF & free 7-day follow-up). Use coupon **CARE50** for ₹50 off!",
        provider: "clinic-assistant",
        action: { label: "Book ₹200 Consult", route: "/appointment" },
      };
    }
    if (/(skin|eczema|acne|psoriasis|hair|pcod|acid|gas|migraine)/i.test(lower)) {
      return {
        reply: isHi
          ? "होम्योपैथी आपकी समस्या की जड़ (constitutional root) पर काम करती है — बिना स्टेरॉयड या साइड इफेक्ट के। सटीक दवा के लिए ₹200 वीडियो परामर्श बुक करें।"
          : "Classical homeopathy addresses the constitutional root cause without steroids or harsh side effects. Book a ₹200 video consult with Dr. Rashi for personalized potencies.",
        provider: "clinic-assistant",
        action: { label: "Book ₹200 Consult", route: "/appointment" },
      };
    }

    return {
      reply: isHi
        ? "नमस्ते! मैं **डॉ. राशी केयर AI** हूँ। आप त्वचा, बाल झड़ना, PCOD, एसिडिटी, ₹200 शुल्क या कूपन (`CARE50`) के बारे में पूछ सकते हैं।"
        : "Namaste! I'm **Rashi Care AI**. Ask me about **skin, hair fall, PCOD, acidity, ₹200 fees, promo codes (`CARE50`), or medicine delivery**!",
      provider: "clinic-assistant",
      action: { label: "Book ₹200 Consult", route: "/appointment" },
    };
  },

  // ==========================================
  // 10. Real Auth & Clinical File Upload APIs
  // ==========================================
  async loginUser({ identifier, email, password }) {
    try {
      const loginId = identifier || email || "";
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: loginId, email: loginId, password }),
        signal: AbortSignal.timeout(5000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Invalid email/mobile number or password");
      }
      return data;
    } catch (err) {
      if (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError") {
        throw new Error("Clinic server is currently unreachable. Please try again shortly.");
      }
      throw err;
    }
  },

  async registerUser({ name, email, phone, password, firebasePhoneToken, sendEmailOtp }) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email || "",
          phone,
          password,
          firebasePhoneToken,
          sendEmailOtp,
          role: "patient",
        }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Failed to register account");
      }
      return data;
    } catch (err) {
      if (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError") {
        throw new Error("Clinic server is currently unreachable. Please try again shortly.");
      }
      throw err;
    }
  },

  async firebaseLogin({ idToken, phone, name }) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/firebase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, phone, name }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Social/OTP sign-in failed");
      }
      return data;
    } catch (err) {
      if (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError") {
        throw new Error("Clinic server is currently unreachable. Please try again shortly.");
      }
      throw err;
    }
  },

  async sendEmailOtp({ email }) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/auth/send-otp`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Unable to send verification OTP");
      }
      return data;
    } catch (err) {
      if (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError") {
        throw new Error("Clinic server is currently unreachable. Please try again shortly.");
      }
      throw err;
    }
  },

  async verifyAccountOtp({ email, otp, firebaseIdToken }) {
    try {
      const headers = await getAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email, otp, firebaseIdToken }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "OTP verification failed");
      }
      return data;
    } catch (err) {
      if (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError") {
        throw new Error("Clinic server is currently unreachable. Please try again shortly.");
      }
      throw err;
    }
  },

  async forgotPassword({ email, phone }) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Unable to verify account for password reset");
      }
      return data;
    } catch (err) {
      if (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError") {
        throw new Error("Clinic server is currently unreachable. Please try again shortly.");
      }
      throw err;
    }
  },

  async resetPassword({ email, token, newPassword }) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, newPassword }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Unable to reset password");
      }
      return data;
    } catch (err) {
      if (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError") {
        throw new Error("Clinic server is currently unreachable. Please try again shortly.");
      }
      throw err;
    }
  },

  async uploadClinicalFile(file) {
    const serverOrigin = API_BASE_URL.replace(/\/api\/?$/, "");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        headers,
        body: formData,
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        const resolvedUrl = data.fileUrl?.startsWith("http")
          ? data.fileUrl
          : `${serverOrigin}${data.fileUrl}`;
        return {
          uploaded: true,
          fileUrl: resolvedUrl,
          label: `${data.originalName || file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`,
        };
      }
    } catch (err) {
      console.warn("⚠️ Upload fallback to local preview:", err.message);
    }

    return {
      uploaded: false,
      fileUrl: null,
      label: `${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`,
    };
  },

  async savePatientProfile({ profileData, patientCaseId = null, token = null }) {
    setStoredData("hp_patient_profile", profileData);

    const headers = !isPlaceholderToken(token)
      ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
      : await getAuthHeaders({ "Content-Type": "application/json" });

    let syncedWithServer = false;

    if (headers.Authorization) {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/profile`, {
          method: "PUT",
          headers,
          body: JSON.stringify({
            name: profileData.name,
            phone: profileData.phone,
            age: profileData.age,
            gender: profileData.gender,
            bloodGroup: profileData.bloodGroup,
            height: profileData.height,
            weight: profileData.weight,
            address: profileData.address,
            emergencyContact: profileData.emergencyContact,
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) syncedWithServer = true;
      } catch (err) {
        console.warn("⚠️ Auth profile sync skipped:", err.message);
      }
    }

    if (patientCaseId) {
      try {
        const res = await fetch(`${API_BASE_URL}/patients/${patientCaseId}/profile`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            name: profileData.name,
            phone: profileData.phone,
            thermalPreference: profileData.thermalPreference,
            allergies: profileData.allergies,
            chronicConditions: profileData.chronicConditions,
            familyHistory: profileData.familyHistory,
            dietHabits: profileData.dietHabits,
            sleepQuality: profileData.sleepQuality,
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) syncedWithServer = true;
      } catch (err) {
        console.warn("⚠️ Patient case profile sync skipped:", err.message);
      }
    }

    return { profileData, syncedWithServer };
  },

  async fetchUserProfile(token = null) {
    const cached = getStoredData("hp_patient_profile", null);
    const headers = !isPlaceholderToken(token)
      ? { Authorization: `Bearer ${token}` }
      : await getAuthHeaders();

    if (headers.Authorization) {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/profile`, {
          headers,
          signal: AbortSignal.timeout(5000),
        });

        if (res.ok) {
          const data = await res.json();
          const merged = { ...(cached || {}), ...data };
          setStoredData("hp_patient_profile", merged);
          return merged;
        }
      } catch (err) {
        console.warn("⚠️ Auth profile fetch fallback:", err.message);
      }
    }

    return cached;
  },

  async addPatientDocument({ patientCaseId = null, document }) {
    if (patientCaseId) {
      try {
        const headers = await getAuthHeaders({ "Content-Type": "application/json" });
        const res = await fetch(`${API_BASE_URL}/patients/${patientCaseId}/documents`, {
          method: "POST",
          headers,
          body: JSON.stringify(document),
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) {
          const updatedCase = await res.json();
          setStoredData("hp_patient_tracing_api", updatedCase);
          return {
            synced: true,
            documents: updatedCase.documents || [],
          };
        }
      } catch (err) {
        console.warn("⚠️ Add document DB fallback:", err.message);
      }
    }

    const existing = getStoredData("hp_patient_documents", []);
    const fallbackDoc = {
      id: `DOC-${Math.floor(100 + Math.random() * 900)}`,
      date: new Date().toISOString().split("T")[0],
      ...document,
    };
    const nextDocs = [fallbackDoc, ...existing];
    setStoredData("hp_patient_documents", nextDocs);
    return { synced: false, documents: nextDocs };
  },

  async deletePatientDocument({ patientCaseId = null, docId }) {
    if (patientCaseId && docId) {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_BASE_URL}/patients/${patientCaseId}/documents/${docId}`, {
          method: "DELETE",
          headers,
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const updatedCase = await res.json();
          setStoredData("hp_patient_tracing_api", updatedCase);
          return {
            synced: true,
            documents: updatedCase.documents || [],
          };
        }
      } catch (err) {
        console.warn("⚠️ Delete document DB fallback:", err.message);
      }
    }

    const existing = getStoredData("hp_patient_documents", []);
    const nextDocs = existing.filter((d) => (d._id || d.docCode || d.id) !== docId);
    setStoredData("hp_patient_documents", nextDocs);
    return { synced: false, documents: nextDocs };
  },

  // ==========================================
  // 11. Clinic Inquiries (Callbacks & Newsletter)
  // ==========================================
  async submitInquiry(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(6000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      if (res.status >= 400 && res.status < 500) {
        throw new Error(data.message || "Unable to submit request.");
      }
    } catch (err) {
      if (
        err.name !== "TypeError" &&
        err.name !== "TimeoutError" &&
        err.name !== "AbortError"
      ) {
        throw err;
      }
      console.warn("⚠️ Inquiry submit offline fallback:", err.message);
    }

    return {
      offline: true,
      message:
        payload?.type === "newsletter"
          ? "Subscribed to Dr. Rashi's Holistic Care Tips!"
          : "Thank you! Dr. Rashi's clinic reception will contact you shortly.",
    };
  },

  async fetchInquiries() {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/inquiries`, {
        headers,
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      }
    } catch (err) {
      console.warn("⚠️ Fetch inquiries skipped:", err.message);
    }
    return [];
  },

  async updateInquiryStatus({ id, status }) {
    const headers = await getAuthHeaders({ "Content-Type": "application/json" });
    const res = await fetch(`${API_BASE_URL}/inquiries/${id}/status`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ status }),
      signal: AbortSignal.timeout(6000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || "Failed to update inquiry status");
    }
    return data;
  },
};
