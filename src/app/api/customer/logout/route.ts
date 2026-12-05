import { NextResponse } from "next/server";
import {
  CUSTOMER_COOKIE_NAME,
  customerCookieOptions,
} from "@/modules/customers/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CUSTOMER_COOKIE_NAME, "", {
    ...customerCookieOptions(0),
    maxAge: 0,
  });
  return res;
}
