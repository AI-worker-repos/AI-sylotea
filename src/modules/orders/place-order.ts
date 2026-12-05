/**
 * Place online COD order — application use case.
 * HTTP routes stay thin: parse request → call this → map result to Response.
 */

import { ZodError } from "zod";
import { orderBodySchema } from "@/modules/orders/order-schema";
import { computeDeliveryCharge } from "@/shared/config/delivery";
import { sendOrderEmails } from "@/modules/communications/email";
import {
  resendApiKey,
  orderFromEmail,
  orderAdminEmail,
  adminSessionSecret,
} from "@/shared/config/env.server";
import {
  getVariantPricingBySlugs,
  type DbVariantEntry,
} from "@/modules/catalog/repository";
import { insertOrder } from "@/modules/orders/repository";
import { dbVariantHasEnough } from "@/modules/stock/stock";
import { createAndStoreInvoice } from "@/modules/media/create-and-store-invoice";
import { buildInvoiceToken } from "@/modules/media/invoice-token";
import { getProductBySlug as staticGetBySlug } from "@/modules/catalog/seed/products";
import { createRateLimiter } from "@/shared/lib/rate-limit";

const isRateLimited = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 5,
});

const INVOICE_TIMEOUT_MS = 12_000;

function generateOrderRef(): string {
  const now = new Date();
  const date = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes)
    .map((b) => (b % 36).toString(36).toUpperCase())
    .join("");
  return `SYL-${date}-${rand}`;
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} timed out after ${ms}ms`)),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export type PlaceOrderSuccess = {
  ok: true;
  orderRef: string;
  total: number;
  subtotal: number;
  deliveryCharge: number;
  items: Array<{
    dbProductId: number;
    name: string;
    variantLabel: string;
    price: number;
    qty: number;
  }>;
  invoiceToken: string | null;
};

export type PlaceOrderFailure = {
  ok: false;
  status: number;
  error: string;
  /** Silent bot success (honeypot) */
  honeypotSuccess?: boolean;
};

export type PlaceOrderResult = PlaceOrderSuccess | PlaceOrderFailure;

export async function placeOrder(input: {
  body: unknown;
  ip: string;
}): Promise<PlaceOrderResult> {
  if (isRateLimited(input.ip)) {
    return {
      ok: false,
      status: 429,
      error: "Too many requests. Please wait a moment and try again.",
    };
  }

  let parsed;
  try {
    parsed = orderBodySchema.parse(input.body);
  } catch (err) {
    if (err instanceof ZodError) {
      const first = err.issues[0];
      return {
        ok: false,
        status: 400,
        error: first?.message ?? "Validation error.",
      };
    }
    return { ok: false, status: 400, error: "Invalid request." };
  }

  if (parsed.honeypot) {
    return {
      ok: false,
      status: 200,
      error: "",
      honeypotSuccess: true,
    };
  }

  const {
    customer_name,
    customer_phone,
    customer_email,
    division,
    district,
    upazila,
    customer_address,
    order_note,
    lines,
  } = parsed;

  const pricedLines: Array<{
    dbProductId: number;
    name: string;
    variantLabel: string;
    price: number;
    qty: number;
  }> = [];

  const slugs = lines.map((l) => l.slug).filter(Boolean) as string[];
  let dbPricingMap: Map<string, DbVariantEntry> = new Map();
  try {
    dbPricingMap = await getVariantPricingBySlugs(slugs);
  } catch (dbErr) {
    console.warn(
      "[orders] DB pricing lookup failed, falling back to static data:",
      dbErr,
    );
  }

  for (const line of lines) {
    const staticP = staticGetBySlug(line.slug);
    const dbEntry = line.slug ? dbPricingMap.get(line.slug) : undefined;
    let variantList: Array<{ label: string; price: number }> | undefined;
    let productName: string;
    let dbProductId: number;
    let isDbVariant = false;

    if (dbEntry && dbEntry.variants.length > 0) {
      variantList = dbEntry.variants;
      productName = staticP?.name ?? line.slug;
      dbProductId = dbEntry.productId;
      isDbVariant = true;
    } else {
      if (!staticP) {
        return {
          ok: false,
          status: 400,
          error:
            "One or more products could not be found. Please refresh and try again.",
        };
      }
      variantList = staticP.variants;
      productName = staticP.name;
      dbProductId = line.productId;
    }

    const variant = variantList.find((v) => v.label === line.variantLabel);
    if (!variant) {
      return {
        ok: false,
        status: 400,
        error:
          "An invalid product size was selected. Please refresh and try again.",
      };
    }

    if (isDbVariant) {
      const dbVariant = dbEntry!.variants.find(
        (v) => v.label === line.variantLabel,
      );
      if (dbVariant) {
        const qty = Math.max(1, Math.floor(line.qty));
        if (
          !dbVariantHasEnough(
            {
              is_available: dbVariant.is_available,
              stock_qty: dbVariant.stock_qty,
            },
            qty,
          )
        ) {
          return {
            ok: false,
            status: 409,
            error: `"${productName}" (${dbVariant.label}) is currently out of stock or has insufficient quantity. Please update your cart and try again.`,
          };
        }
      }
    }

    pricedLines.push({
      dbProductId,
      name: productName,
      variantLabel: variant.label,
      price: variant.price,
      qty: Math.max(1, Math.floor(line.qty)),
    });
  }

  const subtotal = pricedLines.reduce((s, l) => s + l.price * l.qty, 0);
  const deliveryCharge = computeDeliveryCharge(district, upazila, subtotal);
  const total = subtotal + deliveryCharge;
  const orderRef = generateOrderRef();

  try {
    await insertOrder({
      orderRef,
      customerName: customer_name,
      customerPhone: customer_phone,
      customerEmail: customer_email ?? "",
      division,
      district,
      upazila,
      customerAddress: customer_address,
      orderNote: order_note,
      subtotal,
      deliveryCharge,
      total,
      lines: pricedLines.map((l) => ({
        productId: l.dbProductId,
        productName: l.name,
        variantLabel: l.variantLabel,
        unitPrice: l.price,
        qty: l.qty,
      })),
    });
  } catch (dbErr) {
    console.error("[orders] DB persist failed:", dbErr);
  }

  const apiKey = resendApiKey;
  const fromEmail = orderFromEmail;
  const adminEmail = orderAdminEmail;

  if (!apiKey || !fromEmail || !adminEmail) {
    console.error(
      "[orders] Missing Resend env vars (RESEND_API_KEY, ORDER_FROM_EMAIL, ORDER_ADMIN_EMAIL)",
    );
    return {
      ok: false,
      status: 503,
      error:
        "Email service not configured. Please contact us directly at " +
        (adminEmail ?? "info@sylotea.com") +
        ".",
    };
  }

  const emailResult = await sendOrderEmails(apiKey, fromEmail, adminEmail, {
    orderRef,
    customerName: customer_name,
    customerEmail: customer_email,
    customerPhone: customer_phone,
    division,
    district,
    upazila,
    address: customer_address,
    orderNote: order_note ?? "",
    lines: pricedLines,
    subtotal,
    deliveryCharge,
    total,
  });

  if (!emailResult.customerSent && !emailResult.adminSent) {
    console.error("[orders] Both emails failed:", emailResult.errors);
    return {
      ok: false,
      status: 500,
      error:
        "We could not process your order right now. Please try again or contact us directly.",
    };
  }

  let invoiceId: string | null = null;
  try {
    const invoiceResult = await withTimeout(
      createAndStoreInvoice({
        orderRef,
        placedAt: new Date(),
        customerName: customer_name,
        customerPhone: customer_phone,
        customerEmail: customer_email ?? "",
        division,
        district,
        upazila,
        address: customer_address,
        orderNote: order_note,
        lines: pricedLines,
        subtotal,
        deliveryCharge,
        total,
      }),
      INVOICE_TIMEOUT_MS,
      "invoice pipeline",
    );
    if (invoiceResult.ok) {
      invoiceId = invoiceResult.invoiceId;
    } else {
      console.warn(
        `[orders] Invoice unavailable for ${orderRef} (stage=${invoiceResult.stage}). Admin can retry.`,
      );
    }
  } catch (invoiceErr) {
    const msg =
      invoiceErr instanceof Error ? invoiceErr.message : String(invoiceErr);
    console.error(`[orders] Invoice pipeline aborted for ${orderRef}:`, msg);
  }

  const secret = adminSessionSecret;
  const invoiceToken =
    invoiceId && secret ? buildInvoiceToken(orderRef, secret) : null;

  return {
    ok: true,
    orderRef,
    total,
    subtotal,
    deliveryCharge,
    items: pricedLines,
    invoiceToken,
  };
}
