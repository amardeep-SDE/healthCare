// utils/couponHelper.js

export const CLINIC_COUPONS = {
  CARE50: {
    code: "CARE50",
    type: "flat",
    value: 50,
    minAmount: 199,
    label: "₹50 Off on Orders & Consultations",
  },
  FIRST20: {
    code: "FIRST20",
    type: "percent",
    value: 20,
    maxDiscount: 150,
    minAmount: 150,
    label: "20% Off First Visit / Dispensary Order",
  },
  RASHI25: {
    code: "RASHI25",
    type: "flat",
    value: 25,
    minAmount: 100,
    label: "₹25 Instant Clinic Care Discount",
  },
};

/**
 * Validate a clinic coupon code against an INR subtotal and compute the server-trusted payable amount.
 */
export const evaluateCoupon = (rawCode, rawSubtotal) => {
  const subtotal = Number(rawSubtotal);
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return {
      valid: false,
      code: null,
      discount: 0,
      finalAmount: 0,
      message: "A valid positive subtotal is required.",
    };
  }

  const normalizedCode = String(rawCode || "").trim().toUpperCase();
  if (!normalizedCode) {
    return {
      valid: false,
      code: null,
      discount: 0,
      finalAmount: subtotal,
      message: "Please enter a coupon code.",
    };
  }

  const coupon = CLINIC_COUPONS[normalizedCode];
  if (!coupon) {
    return {
      valid: false,
      code: normalizedCode,
      discount: 0,
      finalAmount: subtotal,
      message: `Invalid coupon "${normalizedCode}". Try CARE50 or FIRST20.`,
    };
  }

  if (subtotal < coupon.minAmount) {
    return {
      valid: false,
      code: normalizedCode,
      discount: 0,
      finalAmount: subtotal,
      message: `Coupon ${normalizedCode} requires minimum ₹${coupon.minAmount}.`,
    };
  }

  const rawDiscount =
    coupon.type === "percent"
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.value;

  const cappedDiscount = coupon.maxDiscount
    ? Math.min(rawDiscount, coupon.maxDiscount)
    : rawDiscount;

  // Keep minimum payable ₹1 for payment gateway compatibility
  const discount = Math.min(cappedDiscount, Math.max(0, subtotal - 1));
  const finalAmount = Math.max(1, Number((subtotal - discount).toFixed(2)));

  return {
    valid: true,
    code: coupon.code,
    discount,
    finalAmount,
    label: coupon.label,
    message: `${coupon.code} applied! You saved ₹${discount}.`,
  };
};
