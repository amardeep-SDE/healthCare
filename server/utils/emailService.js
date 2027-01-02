// utils/emailService.js
import axios from "axios";
import nodemailer from "nodemailer";

export const isEmailConfigured = () =>
  Boolean(
    process.env.RESEND_API_KEY ||
      (process.env.SMTP_USER && process.env.SMTP_PASS)
  );

const buildSmtpTransport = () => {
  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

/**
 * Send a clinic transactional email via Resend (if configured) or SMTP/Nodemailer.
 * Fails gracefully when credentials are not configured so auth flows never break.
 */
export const sendClinicEmail = async ({ to, subject, html, text }) => {
  if (!to || !String(to).trim()) {
    return { sent: false, reason: "missing_recipient" };
  }

  const recipient = String(to).trim().toLowerCase();

  if (process.env.RESEND_API_KEY) {
    try {
      await axios.post(
        "https://api.resend.com/emails",
        {
          from:
            process.env.RESEND_FROM_EMAIL ||
            "Dr. Rashi Clinic <onboarding@resend.dev>",
          to: [recipient],
          subject,
          html,
          text,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          timeout: 8000,
        }
      );
      return { sent: true, provider: "resend" };
    } catch (error) {
      console.warn(
        "⚠️ Resend email delivery failed:",
        error.response?.data?.message || error.message
      );
    }
  }

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = buildSmtpTransport();
      await transporter.sendMail({
        from:
          process.env.SMTP_FROM_EMAIL ||
          `Dr. Rashi Clinic <${process.env.SMTP_USER}>`,
        to: recipient,
        subject,
        html,
        text,
      });
      return { sent: true, provider: "smtp" };
    } catch (error) {
      console.warn("⚠️ SMTP email delivery failed:", error.message);
      return { sent: false, reason: error.message };
    }
  }

  return { sent: false, reason: "not_configured" };
};

export const sendOtpEmail = async ({ to, name, otp, purpose = "Account Verification" }) => {
  const safeName = name || "Patient";
  return sendClinicEmail({
    to,
    subject: `${otp} is your Dr. Rashi Clinic verification code`,
    text: `Hello ${safeName}, your Dr. Rashi Clinic ${purpose} OTP is ${otp}. It is valid for 10 minutes.`,
    html: `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff">
        <h2 style="margin:0 0 8px;color:#0f172a">Dr. Rashi's Homeopathic Clinic</h2>
        <p style="margin:0 0 16px;color:#475569;font-size:14px">Hello <strong>${safeName}</strong>, use the verification code below for <strong>${purpose}</strong>:</p>
        <div style="background:#f1f5f9;border-radius:12px;padding:18px;text-align:center;margin:16px 0">
          <span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#0d9488">${otp}</span>
        </div>
        <p style="margin:0;color:#64748b;font-size:13px">This OTP is valid for 10 minutes. If you did not request this code, please ignore this email.</p>
      </div>
    `,
  });
};

export const sendLoginAlertEmail = async ({ to, name, role, userAgent, ip }) => {
  const timestamp = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
  const roleLabel = role === "doctor" ? "Doctor Admin" : "Patient";
  return sendClinicEmail({
    to,
    subject: `New ${roleLabel} Sign-In Alert — Dr. Rashi Clinic`,
    text: `Hello ${name || roleLabel}, your ${roleLabel} account just signed in on ${timestamp} IST from IP ${ip || "Unknown"} (${userAgent || "Browser"}). Only one active session stays logged in at a time.`,
    html: `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff">
        <h2 style="margin:0 0 8px;color:#0f172a">Security Sign-In Alert</h2>
        <p style="margin:0 0 14px;color:#475569;font-size:14px">Hello <strong>${name || roleLabel}</strong>, a new sign-in was detected on your <strong>${roleLabel}</strong> account.</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px;color:#334155">
          <p style="margin:4px 0"><strong>Time:</strong> ${timestamp} IST</p>
          <p style="margin:4px 0"><strong>IP Address:</strong> ${ip || "Unknown"}</p>
          <p style="margin:4px 0"><strong>Device:</strong> ${userAgent || "Web Browser"}</p>
        </div>
        <p style="margin:14px 0 0;color:#64748b;font-size:12px">Single-device session protection is active: any previous device session has been signed out automatically. If this wasn't you, reset your password immediately.</p>
      </div>
    `,
  });
};
