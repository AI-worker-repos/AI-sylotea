import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { getOrderByRefAndPhone } from "@/modules/orders/repository";
import { BD_PHONE_RE, normalisePhone } from "@/modules/customers/phone";

/* ─── Rate limiter (in-memory, per-IP) ───────────────────────────── */
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 10;
const rateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > RATE_MAX_REQUESTS;
}

/* ─── Request schema ─────────────────────────────────────────────── */
const trackSchema = z.object({
  order_ref: z
    .string()
    .trim()
    .min(1, "Order reference is required.")
    .max(20)
    .toUpperCase(),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s\-()]/g, ""))
    .refine((v) => BD_PHONE_RE.test(v), "Enter a valid Bangladeshi mobile number."),
});

/* ─── POST /api/track ────────────────────────────────────────────── */
export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let parsed: { order_ref: string; phone: string };
  try {
    parsed = trackSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Canonical form for lookup; repository also matches last-10 across stored variants.
  const phone = normalisePhone(parsed.phone) ?? parsed.phone;

  try {
    const order = await getOrderByRefAndPhone(parsed.order_ref, phone);

    if (!order) {
      return NextResponse.json(
        {
          error:
            "No order found with that reference and phone number. Please check and try again.",
        },
        { status: 404 },
      );
    }

    // Return only safe, customer-visible fields (no store ids/names)
    return NextResponse.json({
      order_ref: order.order_ref,
      status: order.status,
      district: order.district,
      division: order.division,
      created_at: order.created_at,
      lines: order.lines,
      shipmentCount: order.shipmentCount,
      shipments: order.shipments,
    });
  } catch (err) {
    console.error("[track] DB error:", err);
    return NextResponse.json(
      { error: "Could not look up order. Please try again." },
      { status: 500 },
    );
  }
}
