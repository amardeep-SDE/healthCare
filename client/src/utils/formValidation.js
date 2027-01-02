// src/utils/formValidation.js

export const FIELD_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 60,
  EMAIL_MAX: 100,
  PASSWORD_MIN: 6,
  PASSWORD_MAX: 64,
  PHONE_MIN_DIGITS: 10,
  PHONE_MAX_DIGITS: 15,
  TITLE_MIN: 3,
  TITLE_MAX: 100,
  CONDITION_MIN: 3,
  CONDITION_MAX: 120,
  TAG_MAX: 30,
  DOSAGE_MAX: 80,
  NOTES_MAX: 500,
  DURATION_MAX: 50,
  URL_MAX: 300,
  PRICE_MIN: 1,
  PRICE_MAX: 100000,
  STOCK_MIN: 0,
  STOCK_MAX: 10000,
};

export const VALIDATION_ERRORS = {
  REQUIRED_NAME: "Full name is required.",
  NAME_MIN: `Name must be at least ${FIELD_LIMITS.NAME_MIN} characters.`,
  NAME_MAX: `Name cannot exceed ${FIELD_LIMITS.NAME_MAX} characters.`,
  REQUIRED_EMAIL: "Email address is required.",
  INVALID_EMAIL: "Enter a valid email address.",
  EMAIL_MAX: `Email cannot exceed ${FIELD_LIMITS.EMAIL_MAX} characters.`,
  REQUIRED_IDENTIFIER: "Email or 10-digit mobile number is required.",
  INVALID_IDENTIFIER: "Enter a valid email address or 10-digit mobile number.",
  INVALID_OTP: "Enter the 6-digit verification OTP.",
  REQUIRED_PHONE: "Phone number is required.",
  INVALID_PHONE_IN: "Enter a valid 10-digit Indian mobile number.",
  INVALID_PHONE_INTL: `Enter a valid phone number (${FIELD_LIMITS.PHONE_MIN_DIGITS}–${FIELD_LIMITS.PHONE_MAX_DIGITS} digits with country code).`,
  REQUIRED_PASSWORD: "Password is required.",
  PASSWORD_MIN: `Password must be at least ${FIELD_LIMITS.PASSWORD_MIN} characters.`,
  PASSWORD_MAX: `Password cannot exceed ${FIELD_LIMITS.PASSWORD_MAX} characters.`,
  PASSWORD_MISMATCH: "Passwords do not match.",
  REQUIRED_RESET_CODE: "Reset code is required.",
  RESET_CODE_MAX: "Reset code cannot exceed 64 characters.",
  REQUIRED_CONDITION: "Primary condition / diagnosis is required.",
  CONDITION_MIN: `Enter at least ${FIELD_LIMITS.CONDITION_MIN} characters.`,
  CONDITION_MAX: `Cannot exceed ${FIELD_LIMITS.CONDITION_MAX} characters.`,
  NOTES_MAX: `Cannot exceed ${FIELD_LIMITS.NOTES_MAX} characters.`,
  REQUIRED_REMEDY_NAME: "Remedy / Kit name is required.",
  REMEDY_NAME_MAX: `Remedy name cannot exceed ${FIELD_LIMITS.TITLE_MAX} characters.`,
  REQUIRED_DOSAGE: "Dosage instruction is required.",
  DOSAGE_MAX: `Dosage cannot exceed ${FIELD_LIMITS.DOSAGE_MAX} characters.`,
  REQUIRED_DOC_TITLE: "Document title is required.",
  DOC_TITLE_MIN: `Title must be at least ${FIELD_LIMITS.TITLE_MIN} characters.`,
  DOC_TITLE_MAX: `Title cannot exceed ${FIELD_LIMITS.TITLE_MAX} characters.`,
  REQUIRED_PRICE: "Selling price is required.",
  PRICE_MIN: "Selling price must be at least ₹1 (negative or 0 not allowed).",
  PRICE_INTEGER: "Selling price must be a whole number in ₹.",
  PRICE_MAX: `Selling price cannot exceed ₹${FIELD_LIMITS.PRICE_MAX.toLocaleString("en-IN")}.`,
  MRP_MIN: "MRP / Actual price must be at least ₹1 (negative or 0 not allowed).",
  MRP_BELOW_SELLING: (mrp, selling) =>
    `MRP (₹${mrp}) cannot be less than Selling price (₹${selling}).`,
  STOCK_INVALID: `Stock must be a whole number between 0 and ${FIELD_LIMITS.STOCK_MAX}.`,
  INVALID_URL: "Enter a valid http:// or https:// image URL.",
  URL_MAX: `URL cannot exceed ${FIELD_LIMITS.URL_MAX} characters.`,
  AGE_RANGE: "Age must be between 1 and 120.",
  HEIGHT_RANGE: "Height must be between 30 and 250 cm.",
  WEIGHT_RANGE: "Weight must be between 2 and 300 kg.",
};

export const validatePhoneValue = (val) => {
  const digits = String(val || "").replace(/\D/g, "");
  if (!digits) return VALIDATION_ERRORS.REQUIRED_PHONE;

  // India country code +91 -> expect 91 + 10 mobile digits = 12 digits total (or raw 10 digits)
  if (digits.startsWith("91")) {
    const national = digits.slice(2);
    if (national.length !== 10) {
      return VALIDATION_ERRORS.INVALID_PHONE_IN;
    }
    return true;
  }

  if (digits.length < FIELD_LIMITS.PHONE_MIN_DIGITS || digits.length > FIELD_LIMITS.PHONE_MAX_DIGITS) {
    return VALIDATION_ERRORS.INVALID_PHONE_INTL;
  }
  return true;
};

/**
 * Formats stored phone digits cleanly as +91 XXXXX XXXXX (or +<digits>) before saving.
 */
export const formatPhoneE164Like = (val) => {
  const digits = String(val || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+91 ${digits}`;
  if (digits.startsWith("91") && digits.length === 12) {
    return `+91 ${digits.slice(2)}`;
  }
  return `+${digits}`;
};

export const getNameRules = (requiredMessage = VALIDATION_ERRORS.REQUIRED_NAME) => ({
  required: requiredMessage,
  minLength: { value: FIELD_LIMITS.NAME_MIN, message: VALIDATION_ERRORS.NAME_MIN },
  maxLength: { value: FIELD_LIMITS.NAME_MAX, message: VALIDATION_ERRORS.NAME_MAX },
  validate: (v) =>
    (String(v || "").trim().length >= FIELD_LIMITS.NAME_MIN) || VALIDATION_ERRORS.NAME_MIN,
});

export const getEmailRules = ({ required = true } = {}) => ({
  ...(required ? { required: VALIDATION_ERRORS.REQUIRED_EMAIL } : {}),
  maxLength: { value: FIELD_LIMITS.EMAIL_MAX, message: VALIDATION_ERRORS.EMAIL_MAX },
  validate: (val) => {
    const trimmed = String(val || "").trim();
    if (!trimmed) return required ? VALIDATION_ERRORS.REQUIRED_EMAIL : true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || VALIDATION_ERRORS.INVALID_EMAIL;
  },
});

export const getIdentifierRules = () => ({
  required: VALIDATION_ERRORS.REQUIRED_IDENTIFIER,
  maxLength: { value: FIELD_LIMITS.EMAIL_MAX, message: VALIDATION_ERRORS.EMAIL_MAX },
  validate: (val) => {
    const trimmed = String(val || "").trim();
    if (!trimmed) return VALIDATION_ERRORS.REQUIRED_IDENTIFIER;
    if (trimmed.includes("@")) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || VALIDATION_ERRORS.INVALID_EMAIL;
    }
    const digits = trimmed.replace(/\D/g, "");
    return digits.length >= 10 || VALIDATION_ERRORS.INVALID_IDENTIFIER;
  },
});

export const getOtpRules = () => ({
  required: VALIDATION_ERRORS.INVALID_OTP,
  validate: (val) =>
    /^\d{6}$/.test(String(val || "").trim()) || VALIDATION_ERRORS.INVALID_OTP,
});

export const getPasswordRules = ({ enforceLength = true } = {}) => ({
  required: VALIDATION_ERRORS.REQUIRED_PASSWORD,
  ...(enforceLength
    ? {
        minLength: { value: FIELD_LIMITS.PASSWORD_MIN, message: VALIDATION_ERRORS.PASSWORD_MIN },
        maxLength: { value: FIELD_LIMITS.PASSWORD_MAX, message: VALIDATION_ERRORS.PASSWORD_MAX },
      }
    : {
        maxLength: { value: FIELD_LIMITS.PASSWORD_MAX, message: VALIDATION_ERRORS.PASSWORD_MAX },
      }),
});

export const getPhoneRules = () => ({
  required: VALIDATION_ERRORS.REQUIRED_PHONE,
  validate: validatePhoneValue,
});
