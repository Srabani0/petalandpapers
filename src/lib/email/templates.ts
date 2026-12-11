import { getAppUrl } from "@/lib/app-url";

function baseTemplate(title: string, bodyHtml: string) {
  return `
  <div style="font-family: Georgia, 'Times New Roman', serif; background: #faf6ee; padding: 32px 16px;">
    <div style="max-width: 480px; margin: 0 auto; background: #fffdf8; border: 1px solid #e4dcc8; border-radius: 12px; overflow: hidden;">
      <div style="background: #fdf7eb; padding: 24px 24px 16px; text-align: center; border-bottom: 1px solid #e4dcc8;">
        <img src="${getAppUrl()}/brand/logo-email.png" width="220" height="154" alt="Petal &amp; Papers" style="display: inline-block; width: 220px; height: auto; border: 0;" />
      </div>
      <div style="padding: 32px 28px; color: #241f1a;">
        <h1 style="font-size: 20px; margin: 0 0 16px; color: #1e2a4a;">${title}</h1>
        ${bodyHtml}
      </div>
      <div style="padding: 20px 28px; border-top: 1px solid #e4dcc8; text-align: center;">
        <p style="font-size: 12px; color: #7a756c; margin: 0;">Handcrafted gifts, made from the heart.</p>
      </div>
    </div>
  </div>`;
}

function button(href: string, label: string) {
  return `<a href="${href}" style="display: inline-block; margin-top: 8px; background: #a67c3d; color: #faf6ee; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-family: sans-serif; font-size: 14px;">${label}</a>`;
}

export function registrationEmail({ name, verifyUrl }: { name: string; verifyUrl: string }) {
  return baseTemplate(
    `Welcome, ${name}!`,
    `<p style="line-height: 1.6;">Thanks for joining Petal &amp; Papers. Please verify your email to activate your account.</p>
     ${button(verifyUrl, "Verify My Email")}
     <p style="font-size: 12px; color: #7a756c; margin-top: 20px;">This link expires in 24 hours. If you didn't create this account, you can ignore this email.</p>`,
  );
}

export function emailVerifiedEmail({ name }: { name: string }) {
  return baseTemplate(
    `You're all set, ${name}!`,
    `<p style="line-height: 1.6;">Your email is verified and your account is ready. Start browsing handcrafted, personalized gifts.</p>`,
  );
}

export function passwordResetEmail({ name, otp }: { name: string; otp: string }) {
  return baseTemplate(
    `Reset your password`,
    `<p style="line-height: 1.6;">Hi ${name}, use the code below to reset your password. It expires in 10 minutes.</p>
     <p style="font-family: monospace; font-size: 28px; letter-spacing: 0.3em; text-align: center; background: #f2ead9; padding: 16px; border-radius: 8px; margin: 20px 0;">${otp}</p>
     <p style="font-size: 12px; color: #7a756c;">If you didn't request this, you can safely ignore this email.</p>`,
  );
}

export function orderStatusEmail({
  name,
  orderNumber,
  statusLabel,
  trackingNumber,
  courierName,
  orderUrl,
}: {
  name: string;
  orderNumber: string;
  statusLabel: string;
  trackingNumber?: string | null;
  courierName?: string | null;
  orderUrl: string;
}) {
  const trackingLine =
    trackingNumber || courierName
      ? `<p style="line-height: 1.6;">${courierName ? `Courier: <strong>${courierName}</strong>. ` : ""}${trackingNumber ? `Tracking number: <strong>${trackingNumber}</strong>.` : ""}</p>`
      : "";
  return baseTemplate(
    `Order ${orderNumber} update`,
    `<p style="line-height: 1.6;">Hi ${name}, your order is now <strong>${statusLabel}</strong>.</p>
     ${trackingLine}
     ${button(orderUrl, "View Your Order")}`,
  );
}

export function designPreviewReadyEmail({
  name,
  orderNumber,
  reviewUrl,
}: {
  name: string;
  orderNumber: string;
  reviewUrl: string;
}) {
  return baseTemplate(
    `Your design is ready to review`,
    `<p style="line-height: 1.6;">Hi ${name}, we've finished a design preview for your order ${orderNumber}. Take a look and let us know if it's ready to go, or if you'd like changes.</p>
     ${button(reviewUrl, "Review My Design")}`,
  );
}

/** Escapes user-supplied text before interpolating it into an HTML email. */
export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function contactMessageEmail({
  name,
  email,
  phone,
  topic,
  orderNumber,
  message,
}: {
  name: string;
  email: string;
  phone?: string;
  topic: string;
  orderNumber?: string;
  message: string;
}) {
  const row = (label: string, value: string) =>
    `<tr><td style="padding: 4px 12px 4px 0; color: #7a756c; font-size: 13px; vertical-align: top;">${label}</td><td style="padding: 4px 0; font-size: 14px;">${escapeHtml(value)}</td></tr>`;

  return baseTemplate(
    `New message: ${escapeHtml(topic)}`,
    `<table style="border-collapse: collapse; margin-bottom: 16px;">
       ${row("From", name)}
       ${row("Email", email)}
       ${phone ? row("Phone", phone) : ""}
       ${orderNumber ? row("Order", orderNumber) : ""}
     </table>
     <p style="white-space: pre-wrap; line-height: 1.6; background: #f2ead9; padding: 16px; border-radius: 8px; margin: 0;">${escapeHtml(message)}</p>
     <p style="font-size: 12px; color: #7a756c; margin-top: 16px;">Hit Reply to answer ${escapeHtml(name)} directly.</p>`,
  );
}
