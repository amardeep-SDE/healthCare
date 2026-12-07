// routes/paymentRoutes.js
import express from "express";
import {
  getPaymentKey,
  createPaymentOrder,
  verifyPaymentSignature,
  validateCouponCode,
} from "../controllers/paymentController.js";

const router = express.Router();

router.get("/key", getPaymentKey);
router.post("/validate-coupon", validateCouponCode);
router.post("/create-order", createPaymentOrder);
router.post("/verify", verifyPaymentSignature);

export default router;
