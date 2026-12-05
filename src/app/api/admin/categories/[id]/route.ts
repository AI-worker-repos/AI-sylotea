/**
 * GET / PATCH / DELETE category — Staff mutations become pending requests.
 */

import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "@/shared/db/queries";
import { revalidatePath } from "next/cache";
import {
  requireSuperAdmin,
  canWriteCatalogDirectly,
} from "@/modules/admin/auth";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function parseId(idStr: string): number | null {
  const n = parseInt(idStr, 10);
  return isNaN(n) ? null : n;
}

const updateCategorySchema = z.object({
  label: z.string().min(1).max(100).optional(),
  emoji: z.string().min(1).max(10).optional(),
  description: z.string().max(2000).optional(),
  image_url: z.string().max(500).optional(),
  image_path: z.string().max(500).nullable().optional(),
  sort_order: z.number().int().min(0).optional(),
  is_active: z.boolean().optional(),
});

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid category id." }, { status: 400 });
  const cat = await getCategoryById(id).catch(() => null);
  if (!cat) return NextResponse.json({ error: "Category not found." }, { status: 404 });
  return NextResponse.json({ category: cat });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid category id." }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof updateCategorySchema>;
  try {
    parsed = updateCategorySchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const existing = await getCategoryById(id).catch(() => null);
  if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  try {
    const updated = await updateCategory(id, parsed);
    if (!updated) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/", "layout");

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/categories PATCH]", err);
    return NextResponse.json({ error: "Failed to update category." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid category id." }, { status: 400 });

  const existing = await getCategoryById(id).catch(() => null);
  if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  try {
    const deleted = await deleteCategory(id);
    if (!deleted) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/", "layout");

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error("[admin/categories DELETE]", err);
    const msg = (err as { message?: string }).message ?? "";
    if (msg.includes("foreign key") || msg.includes("a foreign key constraint")) {
      return NextResponse.json(
        {
          error:
            "Cannot delete: one or more products use this category. Reassign them first.",
        },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Failed to delete category." }, { status: 500 });
  }
}
