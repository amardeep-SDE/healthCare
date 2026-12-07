// controllers/paymentController.js
import {
  getRazorpayCredentials,
  createRazorpayClient,
  verifyRazorpaySignature,
} from "../utils/razorpayHelper.js";
import { evaluateCoupon } from "../utils/couponHelper.js";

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

// @desc    Validate a promo/coupon code and return discounted INR amount
// @route   POST /api/payments/validate-coupon
// @access  Public
export const validateCouponCode = (req, res) => {
  const { code, amount } = req.body;
  const evaluation = evaluateCoupon(code, amount);

  if (!evaluation.valid) {
    return res.status(400).json(evaluation);
  }

  res.json(evaluation);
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

    const { amount, currency = "INR", receipt, notes = {}, couponCode } = req.body;
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: "A valid positive payment amount (in INR) is required.",
      });
    }

    let finalAmount = numericAmount;
    let appliedDiscount = 0;
    let verifiedCoupon = null;

    if (couponCode) {
      const couponResult = evaluateCoupon(couponCode, numericAmount);
      if (!couponResult.valid) {
        return res.status(400).json({ message: couponResult.message });
      }
      finalAmount = couponResult.finalAmount;
      appliedDiscount = couponResult.discount;
      verifiedCoupon = couponResult.code;
    }

    const options = {
      amount: Math.round(finalAmount * 100), // Razorpay expects amount in paise
      currency,
      receipt: receipt || `rcpt_${Date.now()}`,
      notes: {
        ...notes,
        ...(verifiedCoupon ? { couponCode: verifiedCoupon, discountInr: String(appliedDiscount) } : {}),
      },
    };

    const order = await razorpay.orders.create(options);

    res.status(201).json({
      success: true,
      order,
      key: process.env.RAZORPAY_KEY_ID.trim(),
      discount: appliedDiscount,
      finalAmount,
      couponCode: verifiedCoupon,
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
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const result = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!result.verified) {
      return res.status(result.statusCode).json({
        verified: false,
        message: result.message,
      });
    }

    res.json({
      verified: true,
      message: result.message,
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
