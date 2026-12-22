// routes/orderRoutes.js
import express from "express";
import {
  placeOrder,
  getMyOrders,
  getAllOrdersForDoctor,
  updateOrderStatus,
  downloadOrderReceipt,
} from "../controllers/orderController.js";
import { protect, doctorOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(protect, placeOrder).get(protect, getMyOrders);
router.get("/all", protect, doctorOnly, getAllOrdersForDoctor);
router.get("/:id/receipt", protect, downloadOrderReceipt);
router.patch("/:id/status", protect, doctorOnly, updateOrderStatus);

export default router;
