import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { getOrderByRefAndPhone } from "@/shared/db/queries";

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

/* ─── BD phone normaliser ────────────────────────────────────────── */
const BD_PHONE_RE = /^(?:\+?880|0)?1[3-9]\d{8}$/;

function normalisePhone(raw: string): string {
  // Strip spaces, dashes, parens then normalise to 01XXXXXXXXX format
  const stripped = raw.replace(/[\s\-()]/g, "");
  if (stripped.startsWith("+880")) return "0" + stripped.slice(4);
  if (stripped.startsWith("880")) return "0" + stripped.slice(3);
  return stripped;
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

  const normalisedPhone = normalisePhone(parsed.phone);

  try {
    const order = await getOrderByRefAndPhone(parsed.order_ref, normalisedPhone);

    if (!order) {
      // Also check without normalisation (in case stored with different format)
      const order2 = await getOrderByRefAndPhone(parsed.order_ref, parsed.phone);
      if (!order2) {
        return NextResponse.json(
          {
            error:
              "No order found with that reference and phone number. Please check and try again.",
          },
          { status: 404 },
        );
      }
      return NextResponse.json({
        order_ref: order2.order_ref,
        status: order2.status,
        district: order2.district,
        division: order2.division,
        created_at: order2.created_at,
        lines: order2.lines,
        shipmentCount: order2.shipmentCount,
        shipments: order2.shipments,
      });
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
