/**
 * GET  /api/admin/categories  — list all categories (admin)
 * POST /api/admin/categories  — create (Super Admin) or request (Staff)
 */

import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  getAllCategoriesAdmin,
  createCategory,
} from "@/shared/db/queries";
import { revalidatePath } from "next/cache";
import {
  requireSuperAdmin,
  canWriteCatalogDirectly,
} from "@/modules/admin/auth";

const createCategorySchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(100)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase letters, numbers, and hyphens only",
    ),
  label: z.string().min(1).max(100),
  emoji: z.string().min(1).max(10),
  description: z.string().max(2000).optional().default(""),
  image_url: z.string().max(500).optional().default(""),
  image_path: z.string().max(500).nullable().optional(),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  try {
    const cats = await getAllCategoriesAdmin();
    return NextResponse.json({ categories: cats });
  } catch (err) {
    console.error("[admin/categories GET]", err);
    return NextResponse.json({ error: "Failed to fetch categories." }, { status: 500 });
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

  let parsed: z.infer<typeof createCategorySchema>;
  try {
    parsed = createCategorySchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  try {
    const categoryId = await createCategory({
      slug: parsed.slug,
      label: parsed.label,
      emoji: parsed.emoji,
      description: parsed.description,
      image_url: parsed.image_url,
      image_path: parsed.image_path ?? null,
      sort_order: parsed.sort_order,
      is_active: parsed.is_active,
    });

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/", "layout");

    return NextResponse.json({ ok: true, categoryId }, { status: 201 });
  } catch (err: unknown) {
    console.error("[admin/categories POST]", err);
    const msg = (err as { message?: string }).message ?? "";
    if (msg.includes("Duplicate entry") && msg.includes("slug")) {
      return NextResponse.json(
        { error: "A category with this slug already exists." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Failed to create category." }, { status: 500 });
  }
}
