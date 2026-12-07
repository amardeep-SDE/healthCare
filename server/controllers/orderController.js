// controllers/orderController.js
import mongoose from "mongoose";
import Order from "../models/orderModel.js";
import { resolveVerifiedPaymentData } from "../utils/razorpayHelper.js";
import { buildPaymentReceiptPdf } from "../utils/generateReceiptPdf.js";

// @desc    Place a new dispensary order
// @route   POST /api/orders
// @access  Public / Patient
export const placeOrder = async (req, res) => {
  try {
    const { items, totalAmount, deliveryAddress, paymentMethod } = req.body;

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
// @route   GET /api/orders/my-orders
// @access  Private / Patient
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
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
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!order) {
      const byCode = await Order.findOneAndUpdate(
        { orderCode: req.params.id },
        { status },
        { new: true }
      );
      if (!byCode) return res.status(404).json({ message: "Order not found" });
      return res.json(byCode);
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
    let order = mongoose.Types.ObjectId.isValid(id) ? await Order.findById(id) : null;
    if (!order) {
      order = await Order.findOne({ orderCode: id });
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
