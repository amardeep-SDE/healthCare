// src/utils/razorpayCheckout.js
import { api } from "../services/api";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

/**
 * Dynamically load Razorpay Checkout SDK once and cache its availability on window.Razorpay.
 */
export const loadRazorpayScript = () => {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existingScript = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existingScript.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

/**
 * Create a backend Razorpay order, open Razorpay Checkout modal, and verify payment signature.
 * Falls back gracefully to demo mode only if backend Razorpay credentials are not configured yet
 * or the API server is unreachable.
 */
export const initiateRazorpayPayment = async ({
  amount,
  description,
  receipt,
  prefill = {},
  notes = {},
  couponCode = null,
}) => {
  const orderInit = await api.createPaymentOrder({ amount, receipt, notes, couponCode });

  if (!orderInit.configured) {
    return {
      status: "demo_fallback",
      reason: orderInit.offline ? "offline" : "unconfigured",
    };
  }

  const sdkLoaded = await loadRazorpayScript();
  if (!sdkLoaded) {
    return {
      status: "failed",
      message: "Unable to load Razorpay Checkout. Please check your internet connection.",
    };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    const options = {
      key: orderInit.key,
      amount: orderInit.order.amount,
      currency: orderInit.order.currency || "INR",
      name: "Dr. Rashi Homeopathy Clinic",
      description: description || "Consultation & Dispensary Payment",
      order_id: orderInit.order.id,
      prefill: {
        name: prefill.name || "",
        email: prefill.email || "",
        contact: prefill.contact ? String(prefill.contact).replace(/[^\d+]/g, "") : "",
      },
      notes,
      theme: {
        color: "#4f46e5",
      },
      modal: {
        ondismiss: () => finish({ status: "cancelled" }),
      },
      handler: async (response) => {
        try {
          await api.verifyPaymentSignature(response);
          finish({
            status: "paid",
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
        } catch (err) {
          finish({
            status: "failed",
            message: err.message || "Payment verification failed.",
          });
        }
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", (resp) => {
      finish({
        status: "failed",
        message: resp?.error?.description || "Payment failed. Please try again.",
      });
    });
    rzp.open();
  });
};
