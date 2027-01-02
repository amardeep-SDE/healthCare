import test from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import mongoose from "mongoose";

import { findDocByIdOrCode, updateDocByIdOrCode } from "../utils/mongoLookup.js";
import { evaluateCoupon } from "../utils/couponHelper.js";
import { verifyRazorpaySignature, resolveVerifiedPaymentData } from "../utils/razorpayHelper.js";
import { protect, doctorOnly, optionalProtect, validateSessionMatch } from "../middleware/authMiddleware.js";
import { generateToken } from "../utils/generateToken.js";
import authRoutes from "../routes/authRoutes.js";
import { bookAppointment, updateAppointmentStatus } from "../controllers/appointmentController.js";
import { placeOrder, updateOrderStatus } from "../controllers/orderController.js";
import { isDoctorUser, isPatientOwner, buildPatientScopeQuery } from "../utils/ownershipHelper.js";
import { formatPatientCaseRecord } from "../utils/patientCaseHelper.js";
import { createPatientCase } from "../controllers/patientCaseController.js";
import { updateMedicine, addMedicine } from "../controllers/medicineController.js";
import {
  forgotPassword,
  resetPassword,
  registerUser,
  loginUser,
  sendVerificationOtp,
  verifyAccountOtp,
  firebaseSocialOrPhoneAuth,
} from "../controllers/authController.js";
import User from "../models/userModel.js";
import inquiryRoutes from "../routes/inquiryRoutes.js";
import { createInquiry, updateInquiryStatus } from "../controllers/inquiryController.js";

import orderRoutes from "../routes/orderRoutes.js";
import medicineRoutes from "../routes/medicineRoutes.js";
import prescriptionRoutes from "../routes/prescriptionRoutes.js";
import patientRoutes from "../routes/patientRoutes.js";
import appointmentRoutes from "../routes/appointmentRoutes.js";
import chatRoutes from "../routes/chatRoutes.js";
import uploadRoutes from "../routes/uploadRoutes.js";

const createMockRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
};

test("mongoLookup routes non-ObjectId business codes to findOne/findOneAndUpdate", async () => {
  const calls = [];
  const validId = new mongoose.Types.ObjectId().toString();
  const mockModel = {
    findById: async (id) => {
      calls.push({ findById: id });
      return { _id: id };
    },
    findByIdAndUpdate: async (id, update) => {
      calls.push({ findByIdAndUpdate: id, update });
      return { _id: id };
    },
    findOne: async (query) => {
      calls.push({ findOne: query });
      return query;
    },
    findOneAndUpdate: async (query, update) => {
      calls.push({ findOneAndUpdate: query, update });
      return query;
    },
  };

  await findDocByIdOrCode(mockModel, "DRR-9994", "appointmentCode");
  await updateDocByIdOrCode(mockModel, "ORD-1234", "orderCode", { status: "Delivered" });
  const missingCode = await findDocByIdOrCode(mockModel, "PT-101", null);
  await findDocByIdOrCode(mockModel, validId, "appointmentCode");

  assert.equal(missingCode, null);
  assert.deepEqual(calls[0], { findOne: { appointmentCode: "DRR-9994" } });
  assert.deepEqual(calls[1].findOneAndUpdate, { orderCode: "ORD-1234" });
  assert.deepEqual(calls[2], { findById: validId });
});

test("evaluateCoupon validates codes, thresholds, and minimum INR 1 floor", () => {
  const validFlat = evaluateCoupon("care50", 200);
  assert.equal(validFlat.valid, true);
  assert.equal(validFlat.code, "CARE50");
  assert.equal(validFlat.discount, 50);
  assert.equal(validFlat.finalAmount, 150);

  const validPercent = evaluateCoupon("FIRST20", 1000);
  assert.equal(validPercent.valid, true);
  assert.equal(validPercent.discount, 150);
  assert.equal(validPercent.finalAmount, 850);

  const belowMin = evaluateCoupon("CARE50", 100);
  assert.equal(belowMin.valid, false);

  const unknown = evaluateCoupon("NOPE", 500);
  assert.equal(unknown.valid, false);
});

test("razorpayHelper verifies authentic HMAC SHA-256 signatures and rejects tampering", () => {
  const prevId = process.env.RAZORPAY_KEY_ID;
  const prevSecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_KEY_ID = "rzp_test_unit";
  process.env.RAZORPAY_KEY_SECRET = "unit_secret_123";

  try {
    const orderId = "order_123";
    const paymentId = "pay_456";
    const validSig = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const ok = verifyRazorpaySignature({ orderId, paymentId, signature: validSig });
    assert.equal(ok.verified, true);
    assert.equal(ok.statusCode, 200);

    const bad = resolveVerifiedPaymentData({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: "tampered_signature_000",
    });
    assert.equal(bad.ok, false);
    assert.equal(bad.statusCode, 400);
  } finally {
    process.env.RAZORPAY_KEY_ID = prevId;
    process.env.RAZORPAY_KEY_SECRET = prevSecret;
  }
});

test("authMiddleware enforces JWT presence and doctor role checks", async () => {
  const resNoToken = createMockRes();
  let nextCalled = false;
  await protect({ headers: {} }, resNoToken, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(resNoToken.statusCode, 401);

  const resPatient = createMockRes();
  doctorOnly({ user: { role: "patient" } }, resPatient, () => {
    nextCalled = true;
  });
  assert.equal(resPatient.statusCode, 403);

  let doctorAllowed = false;
  doctorOnly({ user: { role: "doctor" } }, createMockRes(), () => {
    doctorAllowed = true;
  });
  assert.equal(doctorAllowed, true);

  let optionalProceeded = false;
  await optionalProtect({ headers: {} }, createMockRes(), () => {
    optionalProceeded = true;
  });
  assert.equal(optionalProceeded, true);
});

test("authRoutes exposes real auth endpoints without demo-session bypass", () => {
  const paths = authRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => layer.route.path);

  assert.ok(paths.includes("/register"));
  assert.ok(paths.includes("/login"));
  assert.ok(paths.includes("/forgot-password"));
  assert.ok(paths.includes("/reset-password"));
  assert.ok(paths.includes("/session"));
  assert.ok(paths.includes("/logout"));
  assert.ok(paths.includes("/profile"));
  assert.equal(paths.includes("/demo-session"), false);
});

test("protected routes register auth and doctorOnly middleware layers", () => {
  const getMiddlewareNames = (router, path, method) => {
    const layer = router.stack.find(
      (item) => item.route?.path === path && item.route.methods[method]
    );
    assert.ok(layer, `Expected ${method.toUpperCase()} ${path} route to exist`);
    return layer.route.stack.map((s) => s.name);
  };

  assert.ok(getMiddlewareNames(orderRoutes, "/all", "get").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(orderRoutes, "/:id/status", "patch").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(medicineRoutes, "/", "post").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(medicineRoutes, "/:id", "patch").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(medicineRoutes, "/:id", "delete").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(prescriptionRoutes, "/", "post").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(patientRoutes, "/:id/notes", "patch").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(patientRoutes, "/", "post").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(appointmentRoutes, "/:id/status", "patch").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(appointmentRoutes, "/booked-slots", "get").length > 0);
  assert.ok(getMiddlewareNames(chatRoutes, "/", "post").includes("protect"));
  assert.ok(getMiddlewareNames(uploadRoutes, "/", "post").includes("protect"));
  assert.ok(getMiddlewareNames(inquiryRoutes, "/", "get").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(inquiryRoutes, "/:id/status", "patch").includes("doctorOnly"));
});

test("doctor role cannot self-book appointments or place dispensary orders", async () => {
  const apptRes = createMockRes();
  await bookAppointment(
    {
      user: { _id: "doc1", role: "doctor" },
      body: {
        patientName: "Dr. Rashi Shrivastava",
        patientPhone: "+91 98765 43210",
        patientEmail: "dr.rashi.homeopathy@gmail.com",
        date: "2099-01-01",
        timeSlot: "11:30 AM",
        concern: "Skin & Eczema",
      },
    },
    apptRes
  );
  assert.equal(apptRes.statusCode, 403);

  const orderRes = createMockRes();
  await placeOrder(
    {
      user: { _id: "doc1", role: "doctor" },
      body: {
        items: [{ name: "Test Kit", quantity: 1, price: 200 }],
        totalAmount: 200,
        deliveryAddress: "Clinic",
      },
    },
    orderRes
  );
  assert.equal(orderRes.statusCode, 403);
});

test("invalid status updates are rejected with 400", async () => {
  const apptStatusRes = createMockRes();
  await updateAppointmentStatus({ params: { id: "DRR-1" }, body: { status: "Hacked" } }, apptStatusRes);
  assert.equal(apptStatusRes.statusCode, 400);

  const orderStatusRes = createMockRes();
  await updateOrderStatus({ params: { id: "ORD-1" }, body: { status: "InvalidState" } }, orderStatusRes);
  assert.equal(orderStatusRes.statusCode, 400);
});

test("ownershipHelper isolates records per patient and permits doctor access", () => {
  const doctorUser = { _id: "doc1", role: "doctor", email: "dr.rashi.homeopathy@gmail.com" };
  const patientA = { _id: "patA", role: "patient", email: "a@example.com" };
  const patientB = { _id: "patB", role: "patient", email: "b@example.com" };

  const ownedByA = { patient: "patA", patientEmail: "a@example.com" };
  const unownedGuest = { patient: null, patientEmail: "guest@example.com" };
  const unownedAnonymous = { patient: null };

  assert.equal(isDoctorUser(doctorUser), true);
  assert.equal(isDoctorUser(patientA), false);

  // Doctor can access all records
  assert.equal(isPatientOwner(ownedByA, doctorUser), true);
  assert.equal(isPatientOwner(unownedAnonymous, doctorUser), true);

  // Patient A owns own record, Patient B is blocked
  assert.equal(isPatientOwner(ownedByA, patientA), true);
  assert.equal(isPatientOwner(ownedByA, patientB), false);

  // Unowned guest records never leak to unrelated patients
  assert.equal(isPatientOwner(unownedGuest, patientA), false);
  assert.equal(isPatientOwner(unownedAnonymous, patientA), false);
  assert.equal(
    isPatientOwner({ patient: null, patientEmail: "A@Example.com" }, patientA),
    true
  );

  // Scope queries isolate patient queries cleanly
  assert.deepEqual(buildPatientScopeQuery(null), { _id: null });
  assert.deepEqual(buildPatientScopeQuery(doctorUser), {});
  assert.deepEqual(buildPatientScopeQuery(patientA), { patient: "patA" });
  const scopedWithEmail = buildPatientScopeQuery(patientA, { allowEmailFallback: true });
  assert.equal(Array.isArray(scopedWithEmail.$or), true);
  assert.deepEqual(scopedWithEmail.$or[0], { patient: "patA" });
});

test("patientCaseHelper formats EMR aliases and validates required createPatientCase fields", async () => {
  const formatted = formatPatientCaseRecord({
    _id: "case1",
    patientName: "Priya Verma",
    patientPhone: "+91 98765 00001",
    primaryCondition: "Migraine",
    overallImprovement: 40,
    timeline: [{ date: "2026-12-30", type: "Online Video", notes: "Throbbing headache" }],
    patient: { _id: "u1", gender: "Female", age: 29, bloodGroup: "B+", address: "Prayagraj" },
  });

  assert.equal(formatted.name, "Priya Verma");
  assert.equal(formatted.condition, "Migraine");
  assert.equal(formatted.improvementScore, 40);
  assert.equal(formatted.city, "Prayagraj");
  assert.equal(formatted.totalVisits, 1);

  const badCaseRes = createMockRes();
  await createPatientCase({ body: { patientName: "Only Name" } }, badCaseRes);
  assert.equal(badCaseRes.statusCode, 400);
});

test("addMedicine and updateMedicine reject negative values, decimal stock, and MRP < selling price", async () => {
  const negPriceRes = createMockRes();
  await addMedicine({ body: { name: "Kit", category: "Care Kits", price: -50 } }, negPriceRes);
  assert.equal(negPriceRes.statusCode, 400);

  const mrpBelowSellingRes = createMockRes();
  await addMedicine(
    { body: { name: "Kit", category: "Care Kits", price: 450, originalPrice: 300, stock: 10 } },
    mrpBelowSellingRes
  );
  assert.equal(mrpBelowSellingRes.statusCode, 400);

  const decimalStockRes = createMockRes();
  await addMedicine(
    { body: { name: "Kit", category: "Care Kits", price: 300, stock: 2.5 } },
    decimalStockRes
  );
  assert.equal(decimalStockRes.statusCode, 400);

  const badPriceRes = createMockRes();
  await updateMedicine({ params: { id: "med1" }, body: { price: -10 } }, badPriceRes);
  assert.equal(badPriceRes.statusCode, 400);

  const badMrpUpdateRes = createMockRes();
  await updateMedicine(
    { params: { id: "med1" }, body: { price: 500, originalPrice: 400 } },
    badMrpUpdateRes
  );
  assert.equal(badMrpUpdateRes.statusCode, 400);

  const badStockRes = createMockRes();
  await updateMedicine({ params: { id: "med1" }, body: { stock: -5 } }, badStockRes);
  assert.equal(badStockRes.statusCode, 400);
});

test("forgotPassword and resetPassword validate required inputs cleanly", async () => {
  const missingEmailRes = createMockRes();
  await forgotPassword({ body: {} }, missingEmailRes);
  assert.equal(missingEmailRes.statusCode, 400);

  const shortPasswordRes = createMockRes();
  await resetPassword(
    { body: { email: "pat@example.com", token: "abc", newPassword: "123" } },
    shortPasswordRes
  );
  assert.equal(shortPasswordRes.statusCode, 400);
});

test("single active session validation rejects stale JWTs after newer login or logout", () => {
  const token = generateToken("u1", "doctor", "sid-new-2");
  assert.equal(typeof token, "string");

  assert.equal(
    validateSessionMatch({ _id: "u1", activeSessionId: "sid-new-2" }, { id: "u1", sid: "sid-new-2" }),
    true
  );
  assert.equal(
    validateSessionMatch({ _id: "u1", activeSessionId: "sid-new-2" }, { id: "u1", sid: "sid-old-1" }),
    false
  );
  assert.equal(
    validateSessionMatch({ _id: "u1", activeSessionId: null }, { id: "u1", sid: "sid-old-1" }),
    false
  );
});

test("inquiryController validates callback leads, newsletter emails, and status transitions", async () => {
  const badNewsletterRes = createMockRes();
  await createInquiry({ body: { type: "newsletter", email: "invalid-email" } }, badNewsletterRes);
  assert.equal(badNewsletterRes.statusCode, 400);

  const badCallbackRes = createMockRes();
  await createInquiry({ body: { type: "callback", name: "A", phone: "123" } }, badCallbackRes);
  assert.equal(badCallbackRes.statusCode, 400);

  const badStatusRes = createMockRes();
  await updateInquiryStatus({ params: { id: "inq1" }, body: { status: "Bogus" } }, badStatusRes);
  assert.equal(badStatusRes.statusCode, 400);
});

test("User model keeps optional blank email sparse and normalizes phoneDigits", async () => {
  const elderlyPatient = new User({
    name: "Kamla Devi",
    email: "",
    phone: "+91 98765 43210",
    password: "password123",
  });
  await elderlyPatient.validate();
  assert.equal(elderlyPatient.email, undefined);
  assert.equal(elderlyPatient.phoneDigits, "9876543210");
  assert.equal(await elderlyPatient.matchPassword("wrong"), false);

  const socialPatient = new User({
    name: "Social User",
    phone: "Not Provided",
    authProviders: ["google"],
  });
  await socialPatient.validate();
  assert.equal(socialPatient.phoneDigits, undefined);
  assert.equal(await socialPatient.matchPassword("anything"), false);
});

test("Stage 1 auth routes and validation guards work cleanly", async () => {
  const routePaths = authRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => layer.route.path);
  assert.ok(routePaths.includes("/send-otp"));
  assert.ok(routePaths.includes("/verify-otp"));
  assert.ok(routePaths.includes("/firebase"));

  const badPhoneReg = createMockRes();
  await registerUser({ body: { name: "Ravi", phone: "123", password: "password123" } }, badPhoneReg);
  assert.equal(badPhoneReg.statusCode, 400);

  const badEmailReg = createMockRes();
  await registerUser(
    { body: { name: "Ravi", phone: "9876543210", email: "not-an-email", password: "password123" } },
    badEmailReg
  );
  assert.equal(badEmailReg.statusCode, 400);

  const missingLoginCreds = createMockRes();
  await loginUser({ body: { identifier: "" } }, missingLoginCreds);
  assert.equal(missingLoginCreds.statusCode, 400);

  const badSendOtp = createMockRes();
  await sendVerificationOtp({ body: { email: "bad-email" } }, badSendOtp);
  assert.equal(badSendOtp.statusCode, 400);

  const badVerifyOtp = createMockRes();
  await verifyAccountOtp({ body: { email: "ravi@example.com", otp: "12" } }, badVerifyOtp);
  assert.equal(badVerifyOtp.statusCode, 400);

  const missingFirebaseToken = createMockRes();
  await firebaseSocialOrPhoneAuth({ body: {} }, missingFirebaseToken);
  assert.equal(missingFirebaseToken.statusCode, 400);

  const prevJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const prevPid = process.env.FIREBASE_PROJECT_ID;
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  delete process.env.FIREBASE_PROJECT_ID;
  try {
    const unconfiguredFirebase = createMockRes();
    await firebaseSocialOrPhoneAuth({ body: { idToken: "dummy-token" } }, unconfiguredFirebase);
    assert.equal(unconfiguredFirebase.statusCode, 503);
  } finally {
    if (prevJson !== undefined) process.env.FIREBASE_SERVICE_ACCOUNT_JSON = prevJson;
    if (prevPid !== undefined) process.env.FIREBASE_PROJECT_ID = prevPid;
  }
});
