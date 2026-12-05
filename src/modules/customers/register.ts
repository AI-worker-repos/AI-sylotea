/**
 * Register / upgrade guest → registered customer.
 */
import { z, ZodError } from "zod";
import {
  findOrCreateByPhone,
  getCustomerByPhone,
  setCustomerPassword,
  toPublicCustomer,
} from "@/modules/customers/repository";
import { normalisePhone } from "@/modules/customers/phone";
import {
  hashPassword,
  MIN_PASSWORD_LENGTH,
} from "@/modules/admin/password";
import { writeAudit } from "@/modules/admin/audit";
import { createRateLimiter } from "@/shared/lib/rate-limit";

const isRateLimited = createRateLimiter({ windowMs: 60_000, maxRequests: 8 });

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(200),
});

export type RegisterResult =
  | { ok: true; customerId: number; public: ReturnType<typeof toPublicCustomer> }
  | { ok: false; status: number; error: string };

export async function registerCustomer(input: {
  body: unknown;
  ip: string;
}): Promise<RegisterResult> {
  if (isRateLimited(input.ip)) {
    return { ok: false, status: 429, error: "Too many requests. Please wait." };
  }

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

  const phone = normalisePhone(parsed.phone);
  if (!phone) {
    return {
      ok: false,
      status: 400,
      error: "Enter a valid Bangladesh mobile number.",
    };
  }

  const existing = await getCustomerByPhone(phone);
  if (existing && !existing.is_guest && existing.password_hash) {
    return {
      ok: false,
      status: 409,
      error: "An account already exists for this phone. Please sign in.",
    };
  }

  const customer =
    existing ??
    (await findOrCreateByPhone({
      phone,
      name: parsed.name,
      email: parsed.email || null,
    }));

  const passwordHash = await hashPassword(parsed.password);
  await setCustomerPassword(customer.id, passwordHash, {
    name: parsed.name,
    email: parsed.email || null,
  });

  const updated = (await getCustomerByPhone(phone))!;

  await writeAudit({
    actorId: updated.id,
    actorRole: "customer",
    actorUsername: `customer:${updated.phone}`,
    action: "customer.register",
    entityType: "customer",
    entityId: String(updated.id),
    newValues: { phone: updated.phone, isGuest: false },
    status: "success",
  }).catch(() => undefined);

  return {
    ok: true,
    customerId: updated.id,
    public: toPublicCustomer(updated),
  };
}
