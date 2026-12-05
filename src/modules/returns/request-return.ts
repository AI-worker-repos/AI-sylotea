/**
 * Customer requests a return on a delivered shipment.
 */
import { z, ZodError } from "zod";
import { RETURN_REASONS } from "@/shared/db/schema";
import {
  getShipmentWithOrder,
  hasOpenReturnForShipment,
  insertReturnRequest,
} from "@/modules/returns/repository";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import { normalisePhone } from "@/modules/customers/phone";

const schema = z.object({
  shipmentId: z.number().int().positive(),
  reason: z.enum(RETURN_REASONS),
  customerNote: z.string().trim().max(1000).optional().default(""),
  requestedAmountBdt: z.number().int().positive(),
});

export type RequestReturnResult =
  | { ok: true; returnId: number }
  | { ok: false; status: number; error: string };

export async function requestReturn(input: {
  body: unknown;
  customerId: number;
  customerPhone: string;
  meta?: AuditMeta;
}): Promise<RequestReturnResult> {
  let parsed: z.infer<typeof schema>;
  try {
    parsed = schema.parse(input.body);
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

  const ctx = await getShipmentWithOrder(parsed.shipmentId);
  if (!ctx) {
    return { ok: false, status: 404, error: "Shipment not found." };
  }

  const owns =
    ctx.customer_id === input.customerId ||
    normalisePhone(ctx.customer_phone) === normalisePhone(input.customerPhone);
  if (!owns) {
    return { ok: false, status: 404, error: "Shipment not found." };
  }

  if (ctx.shipment.status !== "delivered") {
    return {
      ok: false,
      status: 400,
      error: "Returns are only available after delivery.",
    };
  }

  if (await hasOpenReturnForShipment(parsed.shipmentId)) {
    return {
      ok: false,
      status: 409,
      error: "A return is already open for this shipment.",
    };
  }

  if (parsed.requestedAmountBdt > ctx.shipment.subtotal) {
    return {
      ok: false,
      status: 400,
      error: "Refund amount cannot exceed merchandise subtotal.",
    };
  }

  const returnId = await insertReturnRequest({
    orderId: ctx.shipment.order_id,
    shipmentId: parsed.shipmentId,
    customerId: input.customerId,
    reason: parsed.reason,
    customerNote: parsed.customerNote,
    requestedAmountBdt: parsed.requestedAmountBdt,
  });

  await writeAudit({
    actorId: input.customerId,
    actorRole: "customer",
    actorUsername: `customer:${input.customerPhone}`,
    action: "return.request",
    entityType: "return_request",
    entityId: String(returnId),
    newValues: {
      shipmentId: parsed.shipmentId,
      amount: parsed.requestedAmountBdt,
      reason: parsed.reason,
    },
    status: "success",
    meta: input.meta,
  });

  return { ok: true, returnId };
}
