import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireSuperAdmin, toPublicAdmin } from "@/modules/admin/auth";
import { listAdminUsers, getAdminUserByUsername } from "@/shared/db/queries";
import { MIN_PASSWORD_LENGTH } from "@/modules/admin/password";

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9._-]{3,50}$/,
      "Username must be 3–50 characters: lowercase letters, numbers, dots, underscores, or hyphens.",
    ),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(200),
});

export async function GET() {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  try {
    const users = await listAdminUsers();
    return NextResponse.json({
      users: users.map(toPublicAdmin),
    });
  } catch (err) {
    console.error("[admin/team GET]", err);
    return NextResponse.json({ error: "Failed to load team." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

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

  const existing = await getAdminUserByUsername(parsed.username).catch(() => null);
  if (existing) {
    return NextResponse.json(
      { error: "That username is already taken." },
      { status: 409 },
    );
  }

  return NextResponse.json(
    { error: "Create store staff from the manager's staff page." },
    { status: 400 },
  );
}
