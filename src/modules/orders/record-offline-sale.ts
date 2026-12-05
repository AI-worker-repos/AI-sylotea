/**
 * Record an in-store (offline) sale — application use case.
 */

import { z, ZodError } from "zod";
import { getProductById } from "@/modules/catalog/repository";
import { isProductSellable } from "@/modules/catalog/sellability";
import { insertOrder } from "@/modules/orders/repository";
import { dbVariantHasEnough } from "@/modules/stock/stock";
import { MAX_LINE_QTY, MAX_CART_LINES } from "@/shared/lib/totals";
import crypto from "node:crypto";

const BD_PHONE_RE = /^(?:\+?880|0)?1[3-9]\d{8}$/;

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

export const offlineSaleSchema = z.object({
  customer_name: z.string().trim().min(2).max(100),
  customer_phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s\-()]/g, ""))
    .refine((v) => BD_PHONE_RE.test(v), "Enter a valid Bangladeshi mobile number."),
  customer_email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .default("")
    .transform((v) => v ?? "")
    .refine(
      (v) => v === "" || z.string().email().safeParse(v).success,
      "Enter a valid email.",
    ),
  customer_address: z.string().trim().max(500).optional().default(""),
  order_note: z.string().trim().max(500).optional().default(""),
  lines: z.array(lineSchema).min(1).max(MAX_CART_LINES),
});

export type RecordOfflineSaleResult =
  | { ok: true; orderRef: string }
  | { ok: false; status: number; error: string };

export async function recordOfflineSale(input: {
  body: unknown;
  recordedBy: number | null;
}): Promise<RecordOfflineSaleResult> {
  let parsed: z.infer<typeof offlineSaleSchema>;
  try {
    parsed = offlineSaleSchema.parse(input.body);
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
  const orderRef = generateOfflineRef();
  const address =
    parsed.customer_address.trim().length > 0
      ? parsed.customer_address.trim()
      : "In-store";

  await insertOrder({
    orderRef,
    customerName: parsed.customer_name,
    customerPhone: parsed.customer_phone,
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
    lines: pricedLines,
  });

  return { ok: true, orderRef };
}
