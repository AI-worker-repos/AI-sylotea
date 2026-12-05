import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireAdmin, isSuperAdmin, isManager } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { createStaff } from "@/modules/admin/create-staff";
import { listUsersByStore } from "@/modules/admin/repository";
import { MIN_PASSWORD_LENGTH } from "@/modules/admin/password";

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,50}$/, "Username must be 3–50 characters: lowercase letters, numbers, dots, underscores, or hyphens."),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(200),
  storeId: z.number().int().positive(),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user" || (!isSuperAdmin(auth.admin) && !isManager(auth.admin))) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const requested = Number(request.nextUrl.searchParams.get("storeId"));
  const storeId = isManager(auth.admin) ? auth.admin.storeId : requested;
  if (!storeId) {
    return NextResponse.json({ error: "Choose a store." }, { status: 400 });
  }
  if (isManager(auth.admin) && requested && requested !== auth.admin.storeId) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    const users = await listUsersByStore(storeId);
    return NextResponse.json({
      users: users
        .filter((u) => u.role === "staff")
        .map((u) => ({
          id: u.id,
          name: u.name,
          username: u.username,
          role: u.role,
          is_active: u.is_active,
          store_id: u.store_id,
        })),
    });
  } catch (err) {
    console.error("[admin/staff GET]", err);
    return NextResponse.json({ error: "Failed to load staff." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof createSchema>;
  try {
    parsed = createSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = await createStaff(
    parsed,
    {
      id: auth.admin.id,
      role: auth.admin.role,
      username: auth.admin.username,
      storeId: auth.admin.storeId,
    },
    auditMetaFrom(request.headers),
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, userId: result.userId }, { status: 201 });
}
