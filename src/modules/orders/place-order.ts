/**
 * Place online COD order — application use case (Run 3: multi-store shipments).
 * HTTP routes stay thin: parse request → call this → map result to Response.
 */

import { ZodError } from "zod";
import { orderBodySchema } from "@/modules/orders/order-schema";
import { getDeliveryZone } from "@/shared/config/delivery";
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
import { splitCartByStore, type PricedLine } from "@/modules/orders/split-cart";
import {
  computeMultiStoreTotals,
  type StoreDeliveryRateRow,
} from "@/modules/orders/multi-store-totals";
import { computeCommissionSnapshot } from "@/modules/orders/commission-snapshot";
import {
  getStoreRateForZone,
  hasCompleteDeliveryRates,
} from "@/modules/orders/delivery-rates";
import {
  hasAcceptedCommission,
  HOUSE_STORE_ID,
} from "@/modules/admin/commissions/channel-gate";
import { getAcceptedCommission } from "@/modules/admin/commissions/repository";
import { findOrCreateByPhone } from "@/modules/customers/repository";
import { normalisePhone } from "@/modules/customers/phone";
import { getSessionCustomerRow } from "@/modules/customers/auth";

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
  shipmentCount: number;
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

  let {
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

  // Signed-in customer: lock contact fields to the session profile.
  const sessionCustomer = await getSessionCustomerRow();
  if (sessionCustomer?.password_hash) {
    const bodyPhone = normalisePhone(customer_phone);
    if (!bodyPhone || bodyPhone !== sessionCustomer.phone) {
      return {
        ok: false,
        status: 403,
        error:
          "Signed-in phone does not match. Sign out to checkout as a guest, or use your account phone.",
      };
    }
    const bodyEmail = (customer_email ?? "").trim().toLowerCase();
    const sessionEmail = (sessionCustomer.email ?? "").trim().toLowerCase();
    if (bodyEmail && sessionEmail && bodyEmail !== sessionEmail) {
      return {
        ok: false,
        status: 403,
        error:
          "Signed-in email does not match. Sign out to checkout as a guest, or use your account email.",
      };
    }
    customer_name = sessionCustomer.name;
    customer_phone = sessionCustomer.phone;
    customer_email = sessionCustomer.email ?? customer_email;
  }

  // Always persist the canonical 01XXXXXXXXX form on the order denorm column.
  const normalisedOrderPhone = normalisePhone(customer_phone);
  if (!normalisedOrderPhone) {
    return {
      ok: false,
      status: 400,
      error: "Enter a valid Bangladesh mobile number.",
    };
  }
  customer_phone = normalisedOrderPhone;

  let customerId: number | null = null;
  try {
    const customer = await findOrCreateByPhone({
      phone: customer_phone,
      name: customer_name,
      email: customer_email,
    });
    customerId = customer.id;
  } catch (err) {
    console.warn("[orders] customer attach failed:", err);
    return {
      ok: false,
      status: 400,
      error: "Enter a valid Bangladesh mobile number.",
    };
  }

  const pricedLines: PricedLine[] = [];
  const responseItems: PlaceOrderSuccess["items"] = [];

  const slugs = lines.map((l) => l.slug).filter(Boolean) as string[];
  let dbPricingMap: Map<string, DbVariantEntry> = new Map();
  try {
    dbPricingMap = await getVariantPricingBySlugs(slugs);
  } catch (dbErr) {
    console.warn("[orders] DB pricing lookup failed:", dbErr);
    return {
      ok: false,
      status: 503,
      error: "Catalog unavailable. Please try again shortly.",
    };
  }

  for (const line of lines) {
    const staticP = staticGetBySlug(line.slug);
    const dbEntry = line.slug ? dbPricingMap.get(line.slug) : undefined;

    if (!dbEntry || dbEntry.variants.length === 0) {
      return {
        ok: false,
        status: 400,
        error:
          "One or more products are unavailable. Please refresh your cart and try again.",
      };
    }

    const productName = staticP?.name ?? line.slug;
    const variant = dbEntry.variants.find((v) => v.label === line.variantLabel);
    if (!variant) {
      return {
        ok: false,
        status: 400,
        error:
          "An invalid product size was selected. Please refresh and try again.",
      };
    }

    const qty = Math.max(1, Math.floor(line.qty));
    if (
      !dbVariantHasEnough(
        {
          is_available: variant.is_available,
          stock_qty: variant.stock_qty,
        },
        qty,
      )
    ) {
      return {
        ok: false,
        status: 409,
        error: `"${productName}" (${variant.label}) is currently out of stock or has insufficient quantity. Please update your cart and try again.`,
      };
    }

    pricedLines.push({
      productId: dbEntry.productId,
      name: productName,
      variantLabel: variant.label,
      price: variant.price,
      qty,
      ownerStoreId: dbEntry.ownerStoreId,
    });
    responseItems.push({
      dbProductId: dbEntry.productId,
      name: productName,
      variantLabel: variant.label,
      price: variant.price,
      qty,
    });
  }

  const groups = splitCartByStore(pricedLines);
  const zone = getDeliveryZone(district, upazila);

  for (const g of groups) {
    if (!(await hasAcceptedCommission(g.storeId, "online"))) {
      return {
        ok: false,
        status: 403,
        error:
          "One or more items cannot be sold online right now. Please remove unavailable items and try again.",
      };
    }
    if (!(await hasCompleteDeliveryRates(g.storeId))) {
      return {
        ok: false,
        status: 503,
        error:
          "Delivery is not configured for one or more items. Please try again later.",
      };
    }
  }

  const ratesByStore = new Map<number, StoreDeliveryRateRow>();
  for (const g of groups) {
    const rate = await getStoreRateForZone(g.storeId, zone);
    if (!rate) {
      return {
        ok: false,
        status: 503,
        error:
          "Delivery is not configured for one or more items. Please try again later.",
      };
    }
    ratesByStore.set(g.storeId, {
      storeId: g.storeId,
      zone,
      chargeBdt: rate.charge_bdt,
      freeDeliveryThresholdBdt: rate.free_delivery_threshold_bdt,
    });
  }

  let totals;
  try {
    totals = computeMultiStoreTotals(groups, zone, ratesByStore);
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Could not compute delivery. Please try again later.",
    };
  }

  const shipmentInputs = [];
  for (const g of groups) {
    const shipTotals = totals.shipments.find((s) => s.storeId === g.storeId)!;
    let rateBps = 0;
    if (g.storeId !== HOUSE_STORE_ID) {
      const accepted = await getAcceptedCommission(g.storeId, "online");
      rateBps = accepted?.rate_bps ?? 0;
    }
    const snap = computeCommissionSnapshot(g.merchandiseSubtotal, rateBps);
    shipmentInputs.push({
      storeId: g.storeId,
      shipmentIndex: g.shipmentIndex,
      subtotal: g.merchandiseSubtotal,
      deliveryCharge: shipTotals.deliveryCharge,
      commissionRateBps: snap.rateBps,
      commissionBase: snap.commissionBase,
      platformShare: snap.platformShare,
      managerNet: snap.managerNet,
      saleChannel: "online" as const,
      lines: g.lines.map((l) => ({
        productId: l.productId,
        productName: l.name,
        variantLabel: l.variantLabel,
        unitPrice: l.price,
        qty: l.qty,
      })),
    });
  }

  const orderRef = generateOrderRef();
  const { subtotal, deliveryCharge, total, shipmentCount } = totals;

  try {
    await insertOrder({
      orderRef,
      customerId,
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
      saleChannel: "online",
      status: "pending",
      shipments: shipmentInputs,
    });
  } catch (dbErr) {
    console.error("[orders] DB persist failed:", dbErr);
    return {
      ok: false,
      status: 500,
      error:
        "We could not save your order. Please try again or contact us directly.",
    };
  }

  const apiKey = resendApiKey();
  const fromEmail = orderFromEmail();
  const adminEmail = orderAdminEmail();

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
    lines: responseItems.map((l) => ({
      dbProductId: l.dbProductId,
      name: l.name,
      variantLabel: l.variantLabel,
      price: l.price,
      qty: l.qty,
    })),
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
        lines: responseItems.map((l) => ({
          dbProductId: l.dbProductId,
          name: l.name,
          variantLabel: l.variantLabel,
          price: l.price,
          qty: l.qty,
        })),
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

  const secret = adminSessionSecret();
  const invoiceToken =
    invoiceId && secret ? buildInvoiceToken(orderRef, secret) : null;

  return {
    ok: true,
    orderRef,
    total,
    subtotal,
    deliveryCharge,
    shipmentCount,
    items: responseItems,
    invoiceToken,
  };
}
