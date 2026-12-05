import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { createManager } from "@/modules/admin/create-manager";
import { listStores } from "@/modules/admin/repository";
import { MIN_PASSWORD_LENGTH } from "@/modules/admin/password";
import { STORE_TYPES } from "@/shared/db/schema";

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,50}$/, "Username must be 3–50 characters: lowercase letters, numbers, dots, underscores, or hyphens."),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(200),
  storeName: z.string().trim().max(100).optional(),
  storeType: z.enum(STORE_TYPES).optional(),
  existingStoreId: z.number().int().positive().nullable().optional(),
});

export async function GET() {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  try {
    const stores = await listStores();
    return NextResponse.json({ stores });
  } catch (err) {
    console.error("[admin/managers GET]", err);
    return NextResponse.json({ error: "Failed to load stores." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin();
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

  const result = await createManager(
    parsed,
    { id: auth.admin.id, role: auth.admin.role, username: auth.admin.username },
    auditMetaFrom(request.headers),
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, userId: result.userId, storeId: result.storeId }, { status: 201 });
}
