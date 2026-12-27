// utils/generateReceiptPdf.js
import PDFDocument from "pdfkit";

/**
 * Generates an official consultation receipt or dispensary tax invoice PDF using PDFKit.
 * @param {Object} record - Appointment or Order record
 * @param {"appointment" | "order"} type - Receipt category
 * @param {Object} res - Express response stream
 */
export const buildPaymentReceiptPdf = (record, type, res) => {
  const doc = new PDFDocument({ margin: 40, size: "A4" });
  doc.pipe(res);

  const isAppointment = type === "appointment";
  const receiptCode = isAppointment
    ? record.appointmentCode || record.id || "DRR-RECEIPT"
    : record.orderCode || record.id || "ORD-INVOICE";

  // 1. Clinic Header
  doc
    .fillColor("#1e1b4b")
    .fontSize(18)
    .font("Helvetica-Bold")
    .text("DR. RASHI'S HOLISTIC HOMEO CLINIC", 40, 40);

  doc
    .fontSize(9)
    .font("Helvetica-Bold")
    .fillColor("#4338ca")
    .text("Dr. Rashi Shrivastava (B.H.M.S.) • Reg. No: CCH / MP-H-2020-84912", 40, 62);

  doc
    .fontSize(8)
    .font("Helvetica")
    .fillColor("#4b5563")
    .text("Golpark, Meerapur, Prayagraj • OPD: 11 AM - 2 PM | 5 PM - 8 PM", 40, 76)
    .text("Phone: +91 95607 97333 | Email: dr.rashi.homeopathy@gmail.com", 40, 88);

  // Right Badge
  doc
    .fontSize(11)
    .font("Helvetica-Bold")
    .fillColor("#1e1b4b")
    .text(isAppointment ? "PAYMENT RECEIPT" : "DISPENSARY INVOICE", 370, 40, { align: "right" });

  doc
    .fontSize(9)
    .font("Helvetica-Bold")
    .fillColor("#059669")
    .text(`STATUS: ${(record.paymentStatus || "PAID").toUpperCase()}`, 370, 56, { align: "right" });

  doc
    .fontSize(8)
    .font("Helvetica")
    .fillColor("#6b7280")
    .text(`Ref No: ${receiptCode}`, 370, 72, { align: "right" })
    .text(
      `Issued: ${new Date(record.createdAt || Date.now()).toLocaleDateString("en-IN")}`,
      370,
      84,
      { align: "right" }
    );

  // Divider
  doc.strokeColor("#4338ca").lineWidth(1.5).moveTo(40, 108).lineTo(555, 108).stroke();

  // 2. Billed To & Transaction Box
  doc.rect(40, 122, 515, 76).fillAndStroke("#f8fafc", "#e2e8f0");

  doc
    .fillColor("#1e293b")
    .fontSize(9)
    .font("Helvetica-Bold")
    .text(isAppointment ? "PATIENT & CONSULTATION DETAILS" : "BILLING & SHIPPING DETAILS", 52, 132);

  doc.font("Helvetica").fontSize(8.5).fillColor("#334155");

  if (isAppointment) {
    doc
      .text(`Patient: ${record.patientName || "Clinic Patient"}`, 52, 148)
      .text(`Concern: ${record.concern || "Constitutional Consultation"}`, 52, 162)
      .text(`Slot: ${record.date || "Scheduled"} • ${record.timeSlot || "11:30 AM"} (${record.mode || "Online Video"})`, 52, 176);
  } else {
    doc
      .text(`Delivery Address: ${record.deliveryAddress || "Clinic Pickup / Golpark, Meerapur, Prayagraj"}`, 52, 148, { width: 280 })
      .text(`Tracking AWB: ${record.trackingId || "DRR-EXP-PENDING"}`, 52, 176);
  }

  doc
    .text(`Payment Method: ${record.paymentMethod || "Razorpay / UPI"}`, 350, 148)
    .text(`Gateway Payment ID: ${record.razorpayPaymentId || "Verified Clinic Entry"}`, 350, 162)
    .text(`Gateway Order ID: ${record.razorpayOrderId || receiptCode}`, 350, 176);

  // 3. Itemized Breakdown Table
  let y = 222;
  doc.rect(40, y, 515, 22).fill("#1e1b4b");
  doc
    .fillColor("#ffffff")
    .fontSize(8.5)
    .font("Helvetica-Bold")
    .text("DESCRIPTION", 52, y + 7)
    .text("QTY", 370, y + 7, { width: 40, align: "center" })
    .text("AMOUNT (INR)", 440, y + 7, { width: 105, align: "right" });

  y += 28;
  doc.font("Helvetica").fontSize(9).fillColor("#1f2937");

  if (isAppointment) {
    const paidFee = Number(record.fee || 200);
    const discountAmt = Number(record.discountAmount || 0);
    const grossFee = paidFee + discountAmt;
    doc
      .text(`${record.mode || "Online Video"} Consultation with Dr. Rashi Shrivastava`, 52, y)
      .text("1", 370, y, { width: 40, align: "center" })
      .text(`Rs. ${grossFee.toFixed(2)}`, 440, y, { width: 105, align: "right" });

    y += 22;
    doc
      .fillColor("#4b5563")
      .text("Digital Case Filing, Prescription PDF & 7-Day Free Follow-Up", 52, y)
      .text("1", 370, y, { width: 40, align: "center" })
      .fillColor("#059669")
      .text("FREE (Rs. 0.00)", 440, y, { width: 105, align: "right" });
    y += 24;

    if (discountAmt > 0) {
      doc
        .fillColor("#059669")
        .text(`Promo Discount (${record.couponCode || "COUPON"})`, 52, y)
        .text("-", 370, y, { width: 40, align: "center" })
        .text(`- Rs. ${discountAmt.toFixed(2)}`, 440, y, { width: 105, align: "right" });
      y += 22;
    }
  } else {
    const items = Array.isArray(record.items) && record.items.length > 0
      ? record.items
      : [{ name: "Prescribed Homeopathic Remedies", quantity: 1, price: record.totalAmount || 0 }];

    for (const item of items) {
      const qty = Number(item.quantity || 1);
      const lineTotal = Number(item.price || 0) * qty;
      doc
        .fillColor("#1f2937")
        .text(item.name || "Homeopathic Remedy", 52, y, { width: 300 })
        .text(String(qty), 370, y, { width: 40, align: "center" })
        .text(`Rs. ${lineTotal.toFixed(2)}`, 440, y, { width: 105, align: "right" });
      y += 22;
    }

    doc
      .fillColor("#4b5563")
      .text("Clinic Protective Packaging & Express Courier", 52, y)
      .text("-", 370, y, { width: 40, align: "center" })
      .fillColor("#059669")
      .text("FREE (Rs. 0.00)", 440, y, { width: 105, align: "right" });
    y += 24;

    const discountAmt = Number(record.discountAmount || 0);
    if (discountAmt > 0) {
      doc
        .fillColor("#059669")
        .text(`Promo Discount (${record.couponCode || "COUPON"})`, 52, y)
        .text("-", 370, y, { width: 40, align: "center" })
        .text(`- Rs. ${discountAmt.toFixed(2)}`, 440, y, { width: 105, align: "right" });
      y += 22;
    }
  }

  // Total Box
  doc.strokeColor("#cbd5e1").lineWidth(1).moveTo(40, y).lineTo(555, y).stroke();
  y += 12;

  const totalVal = isAppointment
    ? Number(record.fee || 200)
    : Number(record.totalAmount || 0);

  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor("#1e1b4b")
    .text("TOTAL PAID", 320, y)
    .fillColor("#059669")
    .text(`Rs. ${totalVal.toFixed(2)}`, 440, y, { width: 105, align: "right" });

  // Footer
  doc
    .fontSize(8)
    .font("Helvetica")
    .fillColor("#6b7280")
    .text(
      "This is a computer-generated payment receipt verified by Dr. Rashi's Holistic Homeo Clinic & Razorpay Gateway.",
      40,
      740,
      { align: "center", width: 515 }
    );

  doc.end();
};
