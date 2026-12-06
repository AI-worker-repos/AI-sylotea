/**
 * POST /api/track/invoice
 *
 * Customer-facing invoice download from Track Order page.
 * Verifies order_ref + phone (same as /api/track) and returns a
 * short-lived signed download URL for the invoice PDF.
 *
 * Body: { order_ref: string; phone: string }
 */

import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { adminSessionSecret, imgApiKey } from "@/shared/config/env.server";
import { getOrderByRefAndPhone, getOrderByRef } from "@/modules/orders/repository";
import { buildSignedDownloadUrl } from "@/modules/media/img-host";
import { BD_PHONE_RE, normalisePhone } from "@/modules/customers/phone";

const schema = z.object({
  order_ref: z.string().min(1).max(30).regex(/^SYL-\d{6}-[A-Z0-9]+$/i, "Invalid order reference."),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s\-()]/g, ""))
    .refine((v) => BD_PHONE_RE.test(v), "Enter a valid Bangladeshi mobile number."),
});

/* ─── Rate limiter (reuse same in-memory approach) ───────────────── */
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;
const rateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > RATE_MAX;
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const secret = adminSessionSecret();
  const apiKey = imgApiKey();
  if (!secret || !apiKey) {
    return NextResponse.json({ error: "Service not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let parsed: { order_ref: string; phone: string };
  try {
    parsed = schema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message ?? "Validation error." }, { status: 400 });
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Verify order exists with matching phone (last-10 BD identity)
  const phone = normalisePhone(parsed.phone) ?? parsed.phone;
  const tracked = await getOrderByRefAndPhone(parsed.order_ref.toUpperCase(), phone);
  if (!tracked) {
    return NextResponse.json(
      { error: "No order found with that reference and phone number." },
      { status: 404 },
    );
  }

  // Get invoice_id from the full order row
  const order = await getOrderByRef(parsed.order_ref.toUpperCase());
  if (!order?.invoice_id) {
    return NextResponse.json(
      { error: "No invoice is available for this order yet. Please contact us." },
      { status: 404 },
    );
  }

  const url = buildSignedDownloadUrl(order.invoice_id, apiKey);
  return NextResponse.json({ url });
}
