import { NextRequest, NextResponse } from "next/server";
import { requireCustomer } from "@/modules/customers/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { requestReturn } from "@/modules/returns/request-return";
import { listReturnsForCustomer } from "@/modules/returns/repository";

export async function GET() {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;

  const rows = await listReturnsForCustomer(auth.customer.id);
  return NextResponse.json({
    returns: rows.map((r) => ({
      id: r.id,
      orderId: r.order_id,
      shipmentId: r.shipment_id,
      status: r.status,
      reason: r.reason,
      requestedAmountBdt: r.requested_amount_bdt,
      approvedAmountBdt: r.approved_amount_bdt,
      createdAt: r.created_at,
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const result = await requestReturn({
    body,
    customerId: auth.customer.id,
    customerPhone: auth.customer.phone,
    meta: auditMetaFrom(request.headers),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(
    { ok: true, returnId: result.returnId },
    { status: 201 },
  );
}
