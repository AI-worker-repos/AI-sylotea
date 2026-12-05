import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireSuperAdmin } from "@/modules/admin/auth";
import {
  getAdminUserById,
  setAdminUserActive,
  updateAdminUserPassword,
} from "@/shared/db/queries";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/modules/admin/password";

const patchSchema = z
  .object({
    is_active: z.boolean().optional(),
    password: z.string().min(MIN_PASSWORD_LENGTH).max(200).optional(),
  })
  .refine((v) => v.is_active !== undefined || v.password !== undefined, {
    message: "Nothing to update.",
  });

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  const { id: idStr } = await ctx.params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid user id." }, { status: 400 });
  }

  const target = await getAdminUserById(id);
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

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

  if (parsed.is_active === false && target.id === auth.admin.id) {
    return NextResponse.json(
      { error: "You cannot deactivate your own account." },
      { status: 400 },
    );
  }

  try {
    if (parsed.password) {
      const passwordHash = await hashPassword(parsed.password);
      await updateAdminUserPassword(id, passwordHash);
    }
    if (parsed.is_active !== undefined) {
      await setAdminUserActive(id, parsed.is_active);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/team PATCH]", err);
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}
