/**
 * Email sending via Resend.
 * Two transactional emails per order:
 *  1. Customer confirmation — branded HTML, items, address, COD note, support info
 *  2. Admin notification   — full order details, customer phone, reply-to customer
 *
 * Contact form still uses EmailJS (unchanged) via /api/contact.
 */

import { Resend } from "resend";
import { site } from "@/shared/config/site";

/* ─── HTML helpers ──────────────────────────────────────────────── */

function esc(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;");
}

/** Canonical storefront URL — production is www.sylotea.com (not beta). */
const EMAIL_SITE_URL = site.url;
// Use the original high-resolution PNG rather than the rasterized hosted WebP,
// which appears pixelated and has an unsuitable dark background in email clients.
const EMAIL_LOGO_URL = "https://img.sylotea.com/img/logo.png";

function buildEmailDocument(title: string, content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#f4f8f0;font-family:Arial,Helvetica,sans-serif;color:#263321;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e8eee4;border-top:4px solid #4a7c23;border-radius:12px;overflow:hidden;">
          <tr>
            <td align="center" style="padding:24px 24px 20px;border-bottom:1px solid #e8eee4;background-color:#fff;">
              <a href="${EMAIL_SITE_URL}" target="_blank" style="display:inline-block;text-decoration:none;background-color:#fff;">
                <img src="${EMAIL_LOGO_URL}" alt="SyloTea — Taste The Tradition" width="220" style="display:block;width:220px;max-width:100%;height:auto;border:0;background-color:#fff;">
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">${content}</td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 24px;background:#f8faf6;border-top:1px solid #e8eee4;color:#6b7280;font-size:12px;line-height:1.6;">
              <p style="margin:0 0 4px;">© ${new Date().getFullYear()} SyloTea · Sylhet, Bangladesh</p>
              <a href="${EMAIL_SITE_URL}" target="_blank" style="color:#4a7c23;text-decoration:underline;">Visit sylotea.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/* ─── Shared types ──────────────────────────────────────────────── */

export interface OrderEmailLine {
  name: string;
  variantLabel: string;
  price: number;
  qty: number;
}

export interface OrderEmailParams {
  orderRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  division: string;
  district: string;
  upazila: string;
  address: string;
  orderNote: string;
  lines: OrderEmailLine[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
}

/* ─── Item table HTML ────────────────────────────────────────────── */

function buildItemTable(lines: OrderEmailLine[]): string {
  const rows = lines
    .map(
      (l) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eee4;">${esc(l.name)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eee4;color:#6b7280;">${esc(l.variantLabel)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eee4;text-align:center;">${l.qty}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eee4;text-align:right;">৳${(l.price * l.qty).toLocaleString("en-BD")}</td>
      </tr>`,
    )
    .join("");

  return `
    <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:14px;margin-top:16px;">
      <thead>
        <tr style="background:#f4f8f0;">
          <th style="padding:10px 12px;text-align:left;color:#4a7c23;font-weight:700;">Product</th>
          <th style="padding:10px 12px;text-align:left;color:#4a7c23;font-weight:700;">Size</th>
          <th style="padding:10px 12px;text-align:center;color:#4a7c23;font-weight:700;">Qty</th>
          <th style="padding:10px 12px;text-align:right;color:#4a7c23;font-weight:700;">Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

/* ─── Customer confirmation email ─────────────────────────────────── */

function buildCustomerEmailHtml(p: OrderEmailParams): string {
  const address = `${esc(p.upazila)}, ${esc(p.district)}, ${esc(p.division)}<br>${esc(p.address)}`;
  const phone = site.contact.phone[0];

  return buildEmailDocument("Order confirmation — SyloTea", `
      <h1 style="margin:0 0 8px;color:#1a2e08;font-size:22px;line-height:1.35;">Order received, ${esc(p.customerName.split(" ")[0])}.</h1>
      <p style="color:#5f6b59;margin:0 0 4px;font-size:15px;line-height:1.6;">Thank you for your order. We will call you shortly to confirm and arrange delivery.</p>

      <!-- Order ref badge -->
      <div style="margin:20px 0;background:#f4f8f0;border-radius:8px;padding:14px 16px;border-left:4px solid #4a7c23;">
        <p style="margin:0;font-size:11px;color:#5f6b59;text-transform:uppercase;letter-spacing:1px;">Order reference</p>
        <p style="margin:4px 0 0;font-size:20px;font-weight:700;color:#1a2e08;letter-spacing:1px;">${esc(p.orderRef)}</p>
      </div>

      ${buildItemTable(p.lines)}

      <table style="width:100%;margin-top:0;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:8px 12px;color:#5f6b59;" colspan="3">Subtotal</td>
          <td style="padding:8px 12px;text-align:right;color:#1a2e08;font-weight:600;">৳${p.subtotal.toLocaleString("en-BD")}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;color:#5f6b59;" colspan="3">Delivery</td>
          <td style="padding:8px 12px;text-align:right;color:${p.deliveryCharge === 0 ? "#4a7c23" : "#1a2e08"};font-weight:600;">
            ${p.deliveryCharge === 0 ? "FREE" : "৳" + p.deliveryCharge.toLocaleString("en-BD")}
          </td>
        </tr>
        <tr style="background:#f4f8f0;">
          <td style="padding:12px;font-weight:700;color:#1a2e08;font-size:16px;" colspan="3">Total</td>
          <td style="padding:12px;text-align:right;font-weight:700;color:#4a7c23;font-size:16px;">৳${p.total.toLocaleString("en-BD")}</td>
        </tr>
      </table>

      <div style="margin:20px 0 0;padding:16px;background:#f8faf6;border:1px solid #e8eee4;border-radius:8px;">
        <p style="margin:0 0 6px;font-weight:700;color:#1a2e08;">Delivery address</p>
        <p style="margin:0;color:#5f6b59;font-size:14px;line-height:1.6;">${address}</p>
        ${p.orderNote ? `<p style="margin:8px 0 0;color:#5f6b59;font-size:14px;line-height:1.5;"><strong>Note:</strong> ${esc(p.orderNote)}</p>` : ""}
      </div>

      <div style="margin:16px 0 0;padding:14px 16px;background:#f4f8f0;border:1px solid #e8eee4;border-radius:8px;">
        <p style="margin:0;font-weight:700;color:#1a2e08;">Payment: Cash on Delivery (COD)</p>
        <p style="margin:4px 0 0;color:#5f6b59;font-size:13px;line-height:1.5;">Pay in cash when your parcel arrives. No advance payment is needed.</p>
      </div>

      <div style="margin:22px 0 0;border-top:1px solid #e8eee4;padding-top:18px;font-size:13px;color:#5f6b59;line-height:1.6;">
        <p style="margin:0 0 4px;">Questions? Contact us:</p>
        <p style="margin:0;"><strong>Phone / WhatsApp:</strong> <a href="tel:${esc(phone)}" style="color:#4a7c23;text-decoration:underline;">${esc(phone)}</a></p>
        <p style="margin:4px 0 0;"><strong>Email:</strong> <a href="mailto:${esc(site.contact.email[0])}" style="color:#4a7c23;text-decoration:underline;">${esc(site.contact.email[0])}</a></p>
      </div>
  `);
}

/* ─── Admin notification email ───────────────────────────────────── */

function buildAdminEmailHtml(p: OrderEmailParams): string {
  const address = `${esc(p.upazila)}, ${esc(p.district)}, ${esc(p.division)} — ${esc(p.address)}`;

  return buildEmailDocument(`New order ${p.orderRef} — SyloTea`, `
      <h1 style="margin:0 0 4px;color:#1a2e08;font-size:21px;line-height:1.35;">New order received</h1>
      <p style="margin:0 0 20px;color:#5f6b59;font-size:14px;">Order reference: <strong style="color:#1a2e08;">${esc(p.orderRef)}</strong></p>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;color:#5f6b59;font-weight:700;width:130px;">Customer</td><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;">${esc(p.customerName)}</td></tr>
        <tr><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;color:#5f6b59;font-weight:700;">Phone</td><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;"><a href="tel:${esc(p.customerPhone)}" style="color:#4a7c23;">${esc(p.customerPhone)}</a></td></tr>
        <tr><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;color:#5f6b59;font-weight:700;">Email</td><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;"><a href="mailto:${esc(p.customerEmail)}" style="color:#4a7c23;">${esc(p.customerEmail)}</a></td></tr>
        <tr><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;color:#5f6b59;font-weight:700;vertical-align:top;">Address</td><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;">${address}</td></tr>
        ${p.orderNote ? `<tr><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;color:#5f6b59;font-weight:700;vertical-align:top;">Note</td><td style="padding:8px 10px;border-bottom:1px solid #e8eee4;">${esc(p.orderNote)}</td></tr>` : ""}
        <tr><td style="padding:8px 10px;color:#5f6b59;font-weight:700;">Payment</td><td style="padding:8px 10px;">Cash on Delivery (COD)</td></tr>
      </table>

      ${buildItemTable(p.lines)}

      <table style="width:100%;margin-top:0;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:8px 12px;color:#5f6b59;" colspan="3">Subtotal</td>
          <td style="padding:8px 12px;text-align:right;">৳${p.subtotal.toLocaleString("en-BD")}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;color:#5f6b59;" colspan="3">Delivery</td>
          <td style="padding:8px 12px;text-align:right;">${p.deliveryCharge === 0 ? "FREE" : "৳" + p.deliveryCharge.toLocaleString("en-BD")}</td>
        </tr>
        <tr style="background:#f4f8f0;">
          <td style="padding:12px;font-weight:700;color:#1a2e08;font-size:15px;" colspan="3">Total</td>
          <td style="padding:12px;text-align:right;font-weight:700;color:#4a7c23;font-size:15px;">৳${p.total.toLocaleString("en-BD")}</td>
        </tr>
      </table>
  `);
}

/* ─── Send functions ─────────────────────────────────────────────── */

let _resend: Resend | null = null;
function getResend(apiKey: string): Resend {
  if (!_resend) _resend = new Resend(apiKey);
  return _resend;
}

export async function sendOrderEmails(
  resendApiKey: string,
  fromEmail: string,
  adminEmail: string,
  params: OrderEmailParams,
): Promise<{ customerSent: boolean; adminSent: boolean; errors: string[] }> {
  const resend = getResend(resendApiKey);
  const errors: string[] = [];

  const [customerResult, adminResult] = await Promise.allSettled([
    resend.emails.send({
      from: `SyloTea <${fromEmail}>`,
      to: [params.customerEmail],
      subject: `Order confirmed — ${params.orderRef} | SyloTea`,
      html: buildCustomerEmailHtml(params),
      replyTo: adminEmail,
    }),
    resend.emails.send({
      from: `SyloTea Orders <${fromEmail}>`,
      to: [adminEmail],
      subject: `New order ${params.orderRef} — ${params.customerName} (${params.customerPhone})`,
      html: buildAdminEmailHtml(params),
      replyTo: params.customerEmail,
    }),
  ]);

  if (customerResult.status === "rejected") {
    const msg = customerResult.reason instanceof Error ? customerResult.reason.message : "Customer email failed";
    errors.push(msg);
    console.error("[email] Customer confirmation failed:", msg);
  }
  if (adminResult.status === "rejected") {
    const msg = adminResult.reason instanceof Error ? adminResult.reason.message : "Admin notification failed";
    errors.push(msg);
    console.error("[email] Admin notification failed:", msg);
  }

  return {
    customerSent: customerResult.status === "fulfilled",
    adminSent: adminResult.status === "fulfilled",
    errors,
  };
}

/* ─── Contact form email (kept for /api/contact, still uses EmailJS) */
// /api/contact already imports sendEmail from here; keep the old export.

const EMAILJS_URL = "https://api.emailjs.com/api/v1.0/email/send";

export async function sendEmail(
  serviceId: string,
  templateId: string,
  publicKey: string,
  privateKey: string,
  params: Record<string, string>,
): Promise<void> {
  const res = await fetch(EMAILJS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      accessToken: privateKey,
      template_params: params,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`EmailJS error ${res.status}: ${text}`);
  }
}
