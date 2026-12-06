/**
 * Record an in-store (offline) sale — application use case (Run 3).
 * Tags attempted_by, creates one shipment, snapshots offline commission.
 */

import { z, ZodError } from "zod";
import { getProductById } from "@/modules/catalog/repository";
import { isProductSellable } from "@/modules/catalog/sellability";
import { insertOrder } from "@/modules/orders/repository";
import { dbVariantHasEnough } from "@/modules/stock/stock";
import { MAX_LINE_QTY, MAX_CART_LINES } from "@/shared/lib/totals";
import { computeCommissionSnapshot } from "@/modules/orders/commission-snapshot";
import {
  hasAcceptedCommission,
  HOUSE_STORE_ID,
} from "@/modules/admin/commissions/channel-gate";
import { getAcceptedCommission } from "@/modules/admin/commissions/repository";
import { writeAudit } from "@/modules/admin/audit";
import { findOrCreateByPhone } from "@/modules/customers/repository";
import { BD_PHONE_RE, normalisePhone } from "@/modules/customers/phone";
import crypto from "node:crypto";

function generateOfflineRef(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(36).toUpperCase())
    .join("")
    .slice(0, 3)
    .padEnd(3, "X");
  return `OFF-${yy}${mm}${dd}-${rand}`;
}

const lineSchema = z.object({
  productId: z.number().int().positive(),
  variantLabel: z.string().min(1).max(50),
  qty: z.number().int().min(1).max(MAX_LINE_QTY),
});

const offlineBodySchema = z.object({
  customer_name: z.string().min(2).max(100),
  customer_phone: z
    .string()
    .min(8)
    .max(20)
    .refine((v) => BD_PHONE_RE.test(v.replace(/\s+/g, "")), {
      message: "Enter a valid Bangladesh mobile number.",
    }),
  customer_email: z.string().email().optional().or(z.literal("")),
  customer_address: z.string().max(500).optional().default(""),
  order_note: z.string().max(1000).optional().default(""),
  storeId: z.number().int().positive(),
  lines: z.array(lineSchema).min(1).max(MAX_CART_LINES),
});

export type RecordOfflineResult =
  | { ok: true; orderRef: string }
  | { ok: false; status: number; error: string };

export async function recordOfflineSale(input: {
  body: unknown;
  recordedBy: number;
  attemptedBy: number;
  actorUsername: string;
  actorStoreId: number | null;
  actorRole: "admin" | "manager" | "staff" | "bootstrap";
}): Promise<RecordOfflineResult> {
  let parsed: z.infer<typeof offlineBodySchema>;
  try {
    parsed = offlineBodySchema.parse(input.body);
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        ok: false,
        status: 400,
        error: err.issues[0]?.message ?? "Validation error.",
      };
    }
    return { ok: false, status: 400, error: "Invalid request." };
  }

  if (input.actorRole !== "admin") {
    if (!input.actorStoreId || parsed.storeId !== input.actorStoreId) {
      return {
        ok: false,
        status: 403,
        error: "You can only record sales for your own store.",
      };
    }
  }

  if (!(await hasAcceptedCommission(parsed.storeId, "offline"))) {
    return {
      ok: false,
      status: 403,
      error: "Accept an offline commission agreement before recording sales.",
    };
  }

  const pricedLines: Array<{
    productId: number;
    productName: string;
    variantLabel: string;
    unitPrice: number;
    qty: number;
  }> = [];

  for (const line of parsed.lines) {
    const product = await getProductById(line.productId);
    if (!product || !isProductSellable(product)) {
      return {
        ok: false,
        status: 400,
        error: "One or more products are unavailable.",
      };
    }
    if (product.owner_store_id !== parsed.storeId) {
      return {
        ok: false,
        status: 400,
        error: "All products must belong to the selected store.",
      };
    }
    const variant = product.variants.find((v) => v.label === line.variantLabel);
    if (!variant) {
      return {
        ok: false,
        status: 400,
        error: `Variant "${line.variantLabel}" not found for ${product.name}.`,
      };
    }
    if (
      !dbVariantHasEnough(
        {
          is_available: variant.is_available,
          stock_qty: variant.stock_qty ?? null,
        },
        line.qty,
      )
    ) {
      return {
        ok: false,
        status: 400,
        error: `Not enough stock for ${product.name} (${line.variantLabel}).`,
      };
    }
    pricedLines.push({
      productId: product.id,
      productName: product.name,
      variantLabel: variant.label,
      unitPrice: variant.price,
      qty: line.qty,
    });
  }

  const subtotal = pricedLines.reduce(
    (sum, l) => sum + l.unitPrice * l.qty,
    0,
  );
  let rateBps = 0;
  if (parsed.storeId !== HOUSE_STORE_ID) {
    const accepted = await getAcceptedCommission(parsed.storeId, "offline");
    rateBps = accepted?.rate_bps ?? 0;
  }
  const snap = computeCommissionSnapshot(subtotal, rateBps);
  const orderRef = generateOfflineRef();
  const address =
    parsed.customer_address.trim().length > 0
      ? parsed.customer_address.trim()
      : "In-store";

  const customerPhone =
    normalisePhone(parsed.customer_phone) ?? parsed.customer_phone;

  let customerId: number | null = null;
  try {
    const customer = await findOrCreateByPhone({
      phone: customerPhone,
      name: parsed.customer_name,
      email: parsed.customer_email || null,
    });
    customerId = customer.id;
  } catch {
    /* keep order even if phone normalisation fails — schema still has denorm fields */
  }

  await insertOrder({
    orderRef,
    customerId,
    customerName: parsed.customer_name,
    customerPhone,
    customerEmail: parsed.customer_email || "",
    division: "In-store",
    district: "In-store",
    upazila: "In-store",
    customerAddress: address,
    orderNote: parsed.order_note || undefined,
    subtotal,
    deliveryCharge: 0,
    total: subtotal,
    saleChannel: "offline",
    status: "delivered",
    paymentStatus: "paid",
    paidAt: new Date(),
    paymentNote: "In-store cash / counter",
    recordedBy: input.recordedBy,
    shipments: [
      {
        storeId: parsed.storeId,
        shipmentIndex: 1,
        status: "delivered",
        subtotal,
        deliveryCharge: 0,
        commissionRateBps: snap.rateBps,
        commissionBase: snap.commissionBase,
        platformShare: snap.platformShare,
        managerNet: snap.managerNet,
        saleChannel: "offline",
        attemptedBy: input.attemptedBy,
        lines: pricedLines,
      },
    ],
  });

  await writeAudit({
    actorId: input.recordedBy,
    actorRole: input.actorRole,
    actorUsername: input.actorUsername,
    action: "offline.sale.record",
    entityType: "order",
    entityId: orderRef,
    newValues: {
      storeId: parsed.storeId,
      attemptedBy: input.attemptedBy,
      subtotal,
      lineCount: pricedLines.length,
      commissionRateBps: snap.rateBps,
    },
    status: "success",
  });

  return { ok: true, orderRef };
}
