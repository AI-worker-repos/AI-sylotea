/**
 * Customer login by phone + password.
 */
import { z, ZodError } from "zod";
import { getCustomerByPhone, toPublicCustomer } from "@/modules/customers/repository";
import { normalisePhone } from "@/modules/customers/phone";
import { verifyPassword } from "@/modules/admin/password";
import { createRateLimiter } from "@/shared/lib/rate-limit";

const isRateLimited = createRateLimiter({ windowMs: 60_000, maxRequests: 10 });

const schema = z.object({
  phone: z.string().trim().min(8).max(20),
  password: z.string().min(1).max(200),
});

export type LoginResult =
  | { ok: true; customerId: number; public: ReturnType<typeof toPublicCustomer> }
  | { ok: false; status: number; error: string };

export async function loginCustomer(input: {
  body: unknown;
  ip: string;
}): Promise<LoginResult> {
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

  const customer = await getCustomerByPhone(phone);
  if (!customer?.password_hash || customer.is_guest) {
    return { ok: false, status: 401, error: "Invalid phone or password." };
  }

  const ok = await verifyPassword(parsed.password, customer.password_hash);
  if (!ok) {
    return { ok: false, status: 401, error: "Invalid phone or password." };
  }

  return {
    ok: true,
    customerId: customer.id,
    public: toPublicCustomer(customer),
  };
}
