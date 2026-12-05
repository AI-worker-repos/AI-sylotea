import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireCustomer } from "@/modules/customers/auth";
import {
  getCustomerById,
  toPublicCustomer,
  updateCustomerProfile,
} from "@/modules/customers/repository";

export async function GET() {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;
  const row = await getCustomerById(auth.customer.id);
  if (!row) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return NextResponse.json({ customer: toPublicCustomer(row) });
}

const patchSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof patchSchema>;
  try {
    parsed = patchSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  await updateCustomerProfile(auth.customer.id, {
    name: parsed.name,
    email: parsed.email === "" ? null : parsed.email,
  });
  const row = await getCustomerById(auth.customer.id);
  return NextResponse.json({ ok: true, customer: row ? toPublicCustomer(row) : null });
}
