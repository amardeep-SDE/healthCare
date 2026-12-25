// utils/razorpayHelper.js
import crypto from "crypto";
import Razorpay from "razorpay";

/**
 * Resolve Razorpay credentials from environment variables.
 * Returns null when either key is missing so callers can handle unconfigured mode cleanly.
 */
export const getRazorpayCredentials = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    return null;
  }

  return { keyId, keySecret };
};

/**
 * Lazily construct a Razorpay SDK instance using configured credentials.
 */
export const createRazorpayClient = () => {
  const credentials = getRazorpayCredentials();
  if (!credentials) {
    return null;
  }

  return new Razorpay({
    key_id: credentials.keyId,
    key_secret: credentials.keySecret,
  });
};

/**
 * Verify a Razorpay checkout signature using HMAC SHA-256 and timing-safe comparison.
 */
export const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  const credentials = getRazorpayCredentials();
  if (!credentials) {
    return {
      configured: false,
      verified: false,
      statusCode: 503,
      message:
        "Razorpay is not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.",
    };
  }

  if (!orderId || !paymentId || !signature) {
    return {
      configured: true,
      verified: false,
      statusCode: 400,
      message:
        "Missing required fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature.",
    };
  }

  const expectedSignature = crypto
    .createHmac("sha256", credentials.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const providedBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");

  const isAuthentic =
    providedBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(providedBuf, expectedBuf);

  if (!isAuthentic) {
    return {
      configured: true,
      verified: false,
      statusCode: 400,
      message: "Invalid payment signature. Verification failed.",
    };
  }

  return {
    configured: true,
    verified: true,
    statusCode: 200,
    message: "Payment signature verified successfully.",
  };
};

/**
 * Validate and extract payment fields from a booking or order request payload.
 * Enforces signature verification whenever Razorpay payment fields are supplied.
 */
export const resolveVerifiedPaymentData = (body = {}) => {
  const orderId = body.razorpayOrderId || body.razorpay_order_id || null;
  const paymentId = body.razorpayPaymentId || body.razorpay_payment_id || null;
  const signature = body.razorpaySignature || body.razorpay_signature || null;

  const hasAnyRazorpayField = Boolean(orderId || paymentId || signature);
  if (!hasAnyRazorpayField) {
    if (getRazorpayCredentials()) {
      return {
        ok: false,
        statusCode: 400,
        message: "Verified Razorpay payment details are required.",
      };
    }

    return {
      ok: true,
      paymentStatus: body.paymentStatus || "Paid",
      paymentMethod: body.paymentMethod,
      razorpayOrderId: null,
      razorpayPaymentId: null,
      razorpaySignature: null,
    };
  }

  const verification = verifyRazorpaySignature({ orderId, paymentId, signature });
  if (!verification.verified) {
    return {
      ok: false,
      statusCode: verification.statusCode,
      message: verification.message,
    };
  }

  return {
    ok: true,
    paymentStatus: "Paid",
    paymentMethod: body.paymentMethod || "Razorpay",
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    razorpaySignature: signature,
  };
};
