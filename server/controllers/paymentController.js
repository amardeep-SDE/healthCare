// controllers/paymentController.js
import crypto from "crypto";
import Razorpay from "razorpay";

/**
 * Resolve Razorpay credentials from environment variables.
 * Returns null when either key is missing so callers can handle unconfigured mode cleanly.
 */
const getRazorpayCredentials = () => {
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
const createRazorpayClient = () => {
  const credentials = getRazorpayCredentials();
  if (!credentials) {
    return null;
  }

  return new Razorpay({
    key_id: credentials.keyId,
    key_secret: credentials.keySecret,
  });
};

// @desc    Get public Razorpay key ID and configuration status
// @route   GET /api/payments/key
// @access  Public
export const getPaymentKey = (req, res) => {
  const credentials = getRazorpayCredentials();

  res.json({
    configured: Boolean(credentials),
    key: credentials ? credentials.keyId : null,
    currency: "INR",
  });
};

// @desc    Create a Razorpay order for consultation fee or medicine order
// @route   POST /api/payments/create-order
// @access  Public
export const createPaymentOrder = async (req, res) => {
  try {
    const razorpay = createRazorpayClient();
    if (!razorpay) {
      return res.status(503).json({
        message:
          "Razorpay is not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.",
      });
    }

    const { amount, currency = "INR", receipt, notes = {} } = req.body;
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: "A valid positive payment amount (in INR) is required.",
      });
    }

    const options = {
      amount: Math.round(numericAmount * 100), // Razorpay expects amount in paise
      currency,
      receipt: receipt || `rcpt_${Date.now()}`,
      notes,
    };

    const order = await razorpay.orders.create(options);

    res.status(201).json({
      success: true,
      order,
      key: process.env.RAZORPAY_KEY_ID.trim(),
    });
  } catch (error) {
    res.status(500).json({
      message: error?.error?.description || error.message || "Failed to create Razorpay order",
    });
  }
};

// @desc    Verify Razorpay payment signature (HMAC SHA-256)
// @route   POST /api/payments/verify
// @access  Public
export const verifyPaymentSignature = (req, res) => {
  try {
    const credentials = getRazorpayCredentials();
    if (!credentials) {
      return res.status(503).json({
        verified: false,
        message:
          "Razorpay is not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.",
      });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        verified: false,
        message:
          "Missing required fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature.",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", credentials.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const providedBuf = Buffer.from(razorpay_signature, "utf8");
    const expectedBuf = Buffer.from(expectedSignature, "utf8");

    const isAuthentic =
      providedBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(providedBuf, expectedBuf);

    if (!isAuthentic) {
      return res.status(400).json({
        verified: false,
        message: "Invalid payment signature. Verification failed.",
      });
    }

    res.json({
      verified: true,
      message: "Payment signature verified successfully.",
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
    });
  } catch (error) {
    res.status(500).json({
      verified: false,
      message: error.message || "Payment verification error",
    });
  }
};
