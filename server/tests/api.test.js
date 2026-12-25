import test from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import mongoose from "mongoose";

import { findDocByIdOrCode, updateDocByIdOrCode } from "../utils/mongoLookup.js";
import { evaluateCoupon } from "../utils/couponHelper.js";
import { verifyRazorpaySignature, resolveVerifiedPaymentData } from "../utils/razorpayHelper.js";
import { protect, doctorOnly, optionalProtect } from "../middleware/authMiddleware.js";
import { issueDemoSession } from "../controllers/authController.js";
import { bookAppointment, updateAppointmentStatus } from "../controllers/appointmentController.js";
import { placeOrder, updateOrderStatus } from "../controllers/orderController.js";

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

test("issueDemoSession returns 403 when ALLOW_DEMO_AUTH is disabled", async () => {
  const prevFlag = process.env.ALLOW_DEMO_AUTH;
  process.env.ALLOW_DEMO_AUTH = "false";
  try {
    const res = createMockRes();
    await issueDemoSession({ body: { role: "doctor" } }, res);
    assert.equal(res.statusCode, 403);
  } finally {
    process.env.ALLOW_DEMO_AUTH = prevFlag;
  }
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
  assert.ok(getMiddlewareNames(medicineRoutes, "/:id", "delete").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(prescriptionRoutes, "/", "post").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(patientRoutes, "/:id/notes", "patch").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(appointmentRoutes, "/:id/status", "patch").includes("doctorOnly"));
  assert.ok(getMiddlewareNames(appointmentRoutes, "/booked-slots", "get").length > 0);
  assert.ok(getMiddlewareNames(chatRoutes, "/", "post").includes("protect"));
  assert.ok(getMiddlewareNames(uploadRoutes, "/", "post").includes("protect"));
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
