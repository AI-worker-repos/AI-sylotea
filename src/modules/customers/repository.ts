/**
 * Customers repository — guests keyed on normalised phone.
 */
import { db } from "@/shared/db/client";
import { customers, orders } from "@/shared/db/schema";
import type { Customer } from "@/shared/db/schema";
import { eq, desc, count, sql } from "drizzle-orm";
import { normalisePhone } from "@/modules/customers/phone";

export async function getCustomerById(id: number): Promise<Customer | null> {
  const [row] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);
  return row ?? null;
}

export async function getCustomerByPhone(
  phoneRaw: string,
): Promise<Customer | null> {
  const phone = normalisePhone(phoneRaw);
  if (!phone) return null;
  const [row] = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, phone))
    .limit(1);
  return row ?? null;
}

export async function findOrCreateByPhone(input: {
  phone: string;
  name: string;
  email?: string | null;
}): Promise<Customer> {
  const phone = normalisePhone(input.phone);
  if (!phone) throw new Error("Invalid phone number.");

  const existing = await getCustomerByPhone(phone);
  if (existing) {
    // Refresh contact fields for guests (do not overwrite registered name/email lightly)
    if (existing.is_guest) {
      const nextName = input.name.trim() || existing.name;
      const nextEmail =
        (input.email ?? "").trim() || existing.email || null;
      if (nextName !== existing.name || nextEmail !== existing.email) {
        await db
          .update(customers)
          .set({
            name: nextName,
            email: nextEmail,
            updated_at: new Date(),
          })
          .where(eq(customers.id, existing.id));
        return (await getCustomerById(existing.id))!;
      }
    }
    return existing;
  }

  const [result] = await db.insert(customers).values({
    phone,
    name: input.name.trim() || "Customer",
    email: (input.email ?? "").trim() || null,
    is_guest: true,
    password_hash: null,
  });
  const id = (result as { insertId: number }).insertId;
  return (await getCustomerById(id))!;
}

export async function setCustomerPassword(
  id: number,
  passwordHash: string,
  opts?: { name?: string; email?: string | null },
): Promise<boolean> {
  const [result] = await db
    .update(customers)
    .set({
      password_hash: passwordHash,
      is_guest: false,
      ...(opts?.name ? { name: opts.name } : {}),
      ...(opts?.email !== undefined ? { email: opts.email } : {}),
      updated_at: new Date(),
    })
    .where(eq(customers.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export async function updateCustomerProfile(
  id: number,
  input: { name?: string; email?: string | null },
): Promise<boolean> {
  const set: Record<string, unknown> = { updated_at: new Date() };
  if (input.name !== undefined) set.name = input.name;
  if (input.email !== undefined) set.email = input.email;
  const [result] = await db
    .update(customers)
    .set(set)
    .where(eq(customers.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export type CustomerListRow = Customer & { order_count: number };

export async function listCustomers(opts?: {
  limit?: number;
  offset?: number;
}): Promise<CustomerListRow[]> {
  const rows = await db
    .select({
      customer: customers,
      order_count: sql<number>`cast(count(${orders.id}) as unsigned)`,
    })
    .from(customers)
    .leftJoin(orders, eq(orders.customer_id, customers.id))
    .groupBy(customers.id)
    .orderBy(desc(customers.created_at))
    .limit(opts?.limit ?? 100)
    .offset(opts?.offset ?? 0);

  return rows.map((r) => ({
    ...r.customer,
    order_count: Number(r.order_count) || 0,
  }));
}

export async function countCustomers(): Promise<number> {
  const [row] = await db.select({ total: count() }).from(customers);
  return row?.total ?? 0;
}

/** Public DTO — never include password_hash. */
export function toPublicCustomer(c: Customer) {
  return {
    id: c.id,
    phone: c.phone,
    email: c.email,
    name: c.name,
    isGuest: c.is_guest,
    createdAt: c.created_at,
  };
}
