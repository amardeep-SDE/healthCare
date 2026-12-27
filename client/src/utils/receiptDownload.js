// src/utils/receiptDownload.js
import toast from "react-hot-toast";
import { getAuthHeaders } from "../store/useAuthStore";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const triggerBlobDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

const openPrintableReceiptFallback = (record, type) => {
  const isAppointment = type === "appointment";
  const code = isAppointment
    ? record.appointmentCode || record.id || "DRR-RECEIPT"
    : record.orderCode || record.id || "ORD-INVOICE";
  const amount = isAppointment ? Number(record.fee || 200) : Number(record.totalAmount || 0);

  const win = window.open("", "_blank", "width=760,height=680");
  if (!win) {
    toast.error("Please allow popups to view your printable receipt.");
    return;
  }

  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Receipt - ${code}</title>
        <style>
          body { font-family: system-ui, sans-serif; padding: 32px; color: #1e293b; }
          .card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px; max-width: 640px; margin: auto; }
          .hdr { display: flex; justify-content: space-between; border-bottom: 2px solid #4338ca; padding-bottom: 12px; margin-bottom: 18px; }
          .badge { background: #dcfce7; color: #166534; padding: 4px 10px; border-radius: 999px; font-weight: 700; font-size: 12px; }
          .row { display: flex; justify-content: space-between; margin: 8px 0; font-size: 14px; }
          .total { border-top: 1px solid #cbd5e1; padding-top: 12px; margin-top: 16px; font-weight: 800; font-size: 18px; color: #059669; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="hdr">
            <div>
              <h2 style="margin:0;color:#1e1b4b;">Dr. Rashi's Holistic Homeo Clinic</h2>
              <p style="margin:4px 0 0;font-size:12px;color:#64748b;">BHMS Certified • Golpark, Meerapur, Prayagraj • +91 95607 97333</p>
            </div>
            <div style="text-align:right;">
              <span class="badge">PAID</span>
              <div style="font-size:12px;margin-top:6px;">Ref: ${code}</div>
            </div>
          </div>
          <div class="row"><span>Type</span><strong>${isAppointment ? "Consultation Receipt" : "Dispensary Invoice"}</strong></div>
          ${
            isAppointment
              ? `<div class="row"><span>Patient</span><strong>${record.patientName || "Patient"}</strong></div>
                 <div class="row"><span>Slot</span><strong>${record.date || ""} ${record.timeSlot || ""} (${record.mode || "Online Video"})</strong></div>`
              : `<div class="row"><span>Delivery Address</span><strong>${record.deliveryAddress || ""}</strong></div>
                 <div class="row"><span>Tracking ID</span><strong>${record.trackingId || "-"}</strong></div>`
          }
          <div class="row"><span>Payment Method</span><strong>${record.paymentMethod || "Razorpay / UPI"}</strong></div>
          ${record.razorpayPaymentId ? `<div class="row"><span>Gateway Payment ID</span><strong>${record.razorpayPaymentId}</strong></div>` : ""}
          <div class="row total"><span>Total Paid</span><span>₹${amount.toFixed(2)}</span></div>
        </div>
        <script>window.onload = () => window.print();</script>
      </body>
    </html>
  `);
  win.document.close();
};

/**
 * Open an official Prescription PDF using the active API base URL with auth headers.
 */
export const openPrescriptionPdf = async (rx) => {
  const rxId = rx?.id || rx?._id || rx?.rxCode || "RX-101";
  const url = `${API_BASE_URL}/prescriptions/${encodeURIComponent(rxId)}/pdf`;

  try {
    const headers = await getAuthHeaders();
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error("Prescription PDF generation failed");

    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const opened = window.open(blobUrl, "_blank");
    if (!opened) {
      triggerBlobDownload(blob, `Prescription-${rxId}.pdf`);
    }
    toast.success("Opening official Doctor Prescription PDF...");
  } catch {
    toast.error("Prescription PDF unavailable while backend is offline.");
  }
};

/**
 * Download an appointment receipt or dispensary invoice PDF from backend, with printable fallback offline.
 */
export const downloadPaymentReceipt = async (record, type = "appointment") => {
  const isAppointment = type === "appointment";
  const recordId = record?.id || record?._id || (isAppointment ? record?.appointmentCode : record?.orderCode);
  if (!recordId) return;

  const params = new URLSearchParams();
  if (isAppointment) {
    if (record.patientName) params.set("patientName", record.patientName);
    if (record.concern) params.set("concern", record.concern);
    if (record.fee) params.set("fee", String(record.fee));
    if (record.date) params.set("date", record.date);
    if (record.timeSlot) params.set("slot", record.timeSlot);
    if (record.mode) params.set("mode", record.mode);
  } else {
    if (record.totalAmount != null) params.set("totalAmount", String(record.totalAmount));
    if (record.deliveryAddress) params.set("address", record.deliveryAddress);
    if (record.trackingId) params.set("trackingId", record.trackingId);
  }
  if (record.paymentMethod) params.set("paymentMethod", record.paymentMethod);
  if (record.razorpayPaymentId) params.set("paymentId", record.razorpayPaymentId);
  if (record.razorpayOrderId) params.set("orderId", record.razorpayOrderId);

  const endpoint = isAppointment
    ? `${API_BASE_URL}/appointments/${encodeURIComponent(recordId)}/receipt`
    : `${API_BASE_URL}/orders/${encodeURIComponent(recordId)}/receipt`;

  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${endpoint}?${params.toString()}`, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error("Receipt generation failed");

    const blob = await res.blob();
    const filename = isAppointment ? `Receipt-${recordId}.pdf` : `Invoice-${recordId}.pdf`;
    triggerBlobDownload(blob, filename);
    toast.success(`${isAppointment ? "Payment Receipt" : "Dispensary Invoice"} downloaded!`);
  } catch {
    toast("Server offline — opening printable receipt view.", { icon: "🖨️" });
    openPrintableReceiptFallback(record, type);
  }
};
