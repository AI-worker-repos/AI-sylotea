import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireAdmin } from "@/modules/admin/auth";
import {
  getAdminUserById,
  updateAdminUserPassword,
} from "@/shared/db/queries";
import {
  hashPassword,
  verifyPassword,
  MIN_PASSWORD_LENGTH,
} from "@/modules/admin/password";

const bodySchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(MIN_PASSWORD_LENGTH).max(200),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  if (auth.admin.kind !== "user") {
    return NextResponse.json(
      { error: "Finish Super Admin setup first." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const user = await getAdminUserById(auth.admin.id);
  if (!user) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const ok = await verifyPassword(parsed.current_password, user.password_hash);
  if (!ok) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 400 },
    );
  }

  const passwordHash = await hashPassword(parsed.new_password);
  await updateAdminUserPassword(user.id, passwordHash);
  return NextResponse.json({ ok: true });
}
