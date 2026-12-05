/**
 * Customer auth guards for Node (API routes + RSC).
 */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  CUSTOMER_COOKIE_NAME,
  parseCustomerSessionValue,
} from "@/modules/customers/session";
import { customerSessionSecret } from "@/shared/config/env.server";
import {
  getCustomerById,
  toPublicCustomer,
} from "@/modules/customers/repository";
import type { Customer } from "@/shared/db/schema";

export type AuthedCustomer = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  isGuest: boolean;
};

export async function getCurrentCustomer(): Promise<AuthedCustomer | null> {
  const secret = customerSessionSecret();
  if (!secret) return null;
  const jar = await cookies();
  const value = jar.get(CUSTOMER_COOKIE_NAME)?.value;
  if (!value) return null;
  const session = await parseCustomerSessionValue(value, secret);
  if (!session) return null;
  const row = await getCustomerById(session.customerId).catch(() => null);
  if (!row || row.is_guest) {
    // Guests may have a session only after register; require non-guest for account
    // Actually: after register is_guest=false. Guests typically have no session.
    // Allow session for registered only.
  }
  if (!row) return null;
  if (!row.password_hash) return null; // must be registered
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    isGuest: row.is_guest,
  };
}

/** Soft session — includes guests if we ever issue cookies to them. */
export async function getSessionCustomerRow(): Promise<Customer | null> {
  const secret = customerSessionSecret();
  if (!secret) return null;
  const jar = await cookies();
  const value = jar.get(CUSTOMER_COOKIE_NAME)?.value;
  if (!value) return null;
  const session = await parseCustomerSessionValue(value, secret);
  if (!session) return null;
  return getCustomerById(session.customerId).catch(() => null);
}

export async function requireCustomer(): Promise<
  | { customer: AuthedCustomer; error?: undefined }
  | { customer?: undefined; error: NextResponse }
> {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return {
      error: NextResponse.json({ error: "Please sign in." }, { status: 401 }),
    };
  }
  return { customer };
}

export { toPublicCustomer };
