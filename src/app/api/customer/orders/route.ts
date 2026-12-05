import { NextResponse } from "next/server";
import { requireCustomer } from "@/modules/customers/auth";
import { listOrdersForCustomer } from "@/modules/orders/repository";

export async function GET() {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;

  const rows = await listOrdersForCustomer(auth.customer.id);
  return NextResponse.json({
    orders: rows.map((o) => ({
      orderRef: o.order_ref,
      status: o.status,
      subtotal: o.subtotal,
      deliveryCharge: o.delivery_charge,
      total: o.total,
      createdAt: o.created_at,
    })),
  });
}
