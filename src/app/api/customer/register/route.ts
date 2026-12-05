import { NextRequest, NextResponse } from "next/server";
import { registerCustomer } from "@/modules/customers/register";
import {
  createCustomerSessionValue,
  CUSTOMER_COOKIE_NAME,
  customerCookieOptions,
} from "@/modules/customers/session";
import { customerSessionSecret } from "@/shared/config/env.server";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  const result = await registerCustomer({ body, ip });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const secret = customerSessionSecret();
  if (!secret) {
    return NextResponse.json(
      { error: "Customer sessions are not configured." },
      { status: 503 },
    );
  }

  const value = await createCustomerSessionValue(secret, result.customerId);
  const res = NextResponse.json(
    { ok: true, customer: result.public },
    { status: 201 },
  );
  res.cookies.set(CUSTOMER_COOKIE_NAME, value, customerCookieOptions());
  return res;
}
