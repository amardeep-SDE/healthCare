// controllers/orderController.js
import Order from "../models/orderModel.js";
import { resolveVerifiedPaymentData } from "../utils/razorpayHelper.js";
import { buildPaymentReceiptPdf } from "../utils/generateReceiptPdf.js";
import { findDocByIdOrCode, updateDocByIdOrCode } from "../utils/mongoLookup.js";
import { buildPatientScopeQuery, isPatientOwner } from "../utils/ownershipHelper.js";

const ALLOWED_ORDER_STATUSES = ["Order Placed", "Dispensed", "In Transit", "Delivered", "Cancelled"];

// @desc    Place a new dispensary order
// @route   POST /api/orders
// @access  Private / Patient
export const placeOrder = async (req, res) => {
  try {
    if (req.user?.role === "doctor") {
      return res.status(403).json({
        message: "Doctor Admin accounts cannot place patient dispensary orders. Switch to Patient mode.",
      });
    }

    const { items, totalAmount, deliveryAddress, paymentMethod } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Order must contain at least one remedy item." });
    }
    if (!Number.isFinite(Number(totalAmount)) || Number(totalAmount) <= 0) {
      return res.status(400).json({ message: "Valid positive order amount is required." });
    }
    if (!deliveryAddress?.trim()) {
      return res.status(400).json({ message: "Delivery address is required." });
    }

    const paymentCheck = resolveVerifiedPaymentData(req.body);
    if (!paymentCheck.ok) {
      return res.status(paymentCheck.statusCode).json({ message: paymentCheck.message });
    }

    const orderCode = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const trackingId = `DRR-EXP-${Math.floor(100000 + Math.random() * 900000)}`;
    const estimatedDelivery = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];

    const newOrder = new Order({
      orderCode,
      patient: req.user?._id || null,
      items,
      totalAmount,
      couponCode: req.body.couponCode || null,
      discountAmount: Number(req.body.discountAmount) || 0,
      shippingFee: 0,
      paymentMethod: paymentCheck.paymentMethod || paymentMethod || "UPI",
      paymentStatus: paymentCheck.paymentStatus,
      razorpayOrderId: paymentCheck.razorpayOrderId,
      razorpayPaymentId: paymentCheck.razorpayPaymentId,
      razorpaySignature: paymentCheck.razorpaySignature,
      status: "Dispensed",
      trackingId,
      deliveryAddress,
      estimatedDelivery,
    });

    const saved = await newOrder.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get patient orders
// @route   GET /api/orders
// @access  Private / Patient
export const getMyOrders = async (req, res) => {
  try {
    const query = buildPatientScopeQuery(req.user);
    const orders = await Order.find(query).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all orders for Dr. Rashi (Super Admin)
// @route   GET /api/orders/all
// @access  Doctor
export const getAllOrdersForDoctor = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update order fulfillment status (Dispensed -> In Transit -> Delivered)
// @route   PATCH /api/orders/:id/status
// @access  Doctor
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Invalid order status: ${status}` });
    }

    const order = await updateDocByIdOrCode(Order, req.params.id, "orderCode", { status });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Download PDF invoice for a dispensary order
// @route   GET /api/orders/:id/receipt
// @access  Public / Patient
export const downloadOrderReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await findDocByIdOrCode(Order, id, "orderCode");

    if (order && req.user && !isPatientOwner(order, req.user)) {
      return res.status(403).json({ message: "Not authorized to download this invoice" });
    }

    const invoiceData = order || {
      orderCode: id,
      totalAmount: Number(req.query.totalAmount) || 0,
      deliveryAddress: req.query.address || "Registered Patient Address",
      trackingId: req.query.trackingId || "DRR-EXP-DISPENSARY",
      paymentStatus: "Paid",
      paymentMethod: req.query.paymentMethod || "Razorpay / UPI",
      razorpayPaymentId: req.query.paymentId || null,
      razorpayOrderId: req.query.orderId || null,
      items: [],
    };

    const code = invoiceData.orderCode || id;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="Invoice-${code}.pdf"`);
    buildPaymentReceiptPdf(invoiceData, "order", res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
