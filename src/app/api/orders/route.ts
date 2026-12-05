import { NextRequest, NextResponse } from "next/server";
import { placeOrder } from "@/modules/orders/place-order";

/** POST /api/orders — thin HTTP adapter over placeOrder use case. */
export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";

    const result = await placeOrder({ body, ip });

    if (!result.ok) {
      if (result.honeypotSuccess) {
        return NextResponse.json({
          success: true,
          orderRef: "SYL-000000-BOT",
        });
      }
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    return NextResponse.json({
      success: true,
      orderRef: result.orderRef,
      total: result.total,
      subtotal: result.subtotal,
      deliveryCharge: result.deliveryCharge,
      shipmentCount: result.shipmentCount,
      items: result.items,
      invoiceToken: result.invoiceToken,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[orders] Unhandled error:", msg);
    return NextResponse.json(
      {
        error:
          "We could not process your order right now. Please try again or contact us directly.",
      },
      { status: 500 },
    );
  }
}
