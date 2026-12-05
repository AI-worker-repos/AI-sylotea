import { NextResponse } from "next/server";
import { requireCustomer } from "@/modules/customers/auth";
import { getOrderForCustomer } from "@/modules/orders/repository";

interface Ctx {
  params: Promise<{ ref: string }>;
}

export async function GET(_request: Request, ctx: Ctx) {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;

  const { ref } = await ctx.params;
  const order = await getOrderForCustomer(auth.customer.id, ref.toUpperCase());
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({
    orderRef: order.order_ref,
    status: order.status,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    customerEmail: order.customer_email,
    division: order.division,
    district: order.district,
    upazila: order.upazila,
    address: order.customer_address,
    orderNote: order.order_note,
    subtotal: order.subtotal,
    deliveryCharge: order.delivery_charge,
    total: order.total,
    createdAt: order.created_at,
    shipmentCount: order.shipments.length,
    shipments: order.shipments,
    lines: order.lines.map((l) => ({
      productName: l.product_name,
      variantLabel: l.variant_label,
      unitPrice: l.unit_price,
      qty: l.qty,
      shipmentId: l.shipment_id,
    })),
  });
}
