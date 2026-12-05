import { z } from "zod";
import { MAX_LINE_QTY, MAX_CART_LINES } from "@/shared/lib/totals";

const BD_PHONE_RE = /^(?:\+?880|0)?1[3-9]\d{8}$/;

export const orderLineSchema = z.object({
  productId: z.number().int().positive(),
  slug: z.string().min(1).max(200),
  name: z.string().min(1).max(200),
  variantLabel: z.string().min(1).max(50),
  qty: z.number().int().min(1).max(MAX_LINE_QTY),
});

export const orderBodySchema = z.object({
  customer_name: z.string().trim().min(2, "Full name is required.").max(100),
  customer_phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s\-()]/g, ""))
    .refine((v) => BD_PHONE_RE.test(v), "Enter a valid Bangladeshi mobile number."),
  customer_email: z.string().trim().email("Enter a valid email address.").max(200),
  division: z.string().trim().min(1, "Division is required.").max(100),
  district: z.string().trim().min(1, "District is required.").max(100),
  upazila: z.string().trim().min(1, "Upazila is required.").max(100),
  customer_address: z
    .string()
    .trim()
    .min(10, "Enter your full delivery address.")
    .max(500),
  order_note: z.string().trim().max(500).optional().default(""),
  honeypot: z.string().max(0, "Spam detected.").optional().default(""),
  lines: z
    .array(orderLineSchema)
    .min(1, "Cart is empty.")
    .max(MAX_CART_LINES, `Cannot order more than ${MAX_CART_LINES} different items at once.`),
});

export type OrderBody = z.infer<typeof orderBodySchema>;
export type OrderLine = z.infer<typeof orderLineSchema>;
