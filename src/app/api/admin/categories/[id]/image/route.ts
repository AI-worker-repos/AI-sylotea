/**
 * POST / DELETE category images.
 * Super Admin: updates live category.
 * Staff POST: upload only (no DB write). Staff DELETE: forbidden.
 */

import { NextRequest, NextResponse } from "next/server";
import { imgApiKey } from "@/shared/config/env.server";
import { getCategoryById, updateCategory } from "@/shared/db/queries";
import { revalidatePath } from "next/cache";
import {
  requireSuperAdmin,
  canWriteCatalogDirectly,
} from "@/modules/admin/auth";

const IMG_BASE_URL = "https://img.sylotea.com";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

interface RouteContext {
  params: Promise<{ id: string }>;
}

function parseId(idStr: string): number | null {
  const n = parseInt(idStr, 10);
  return isNaN(n) ? null : n;
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  const apiKey = imgApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Image service not configured (IMG_API_KEY missing)." },
      { status: 503 },
    );
  }

  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid category id." }, { status: 400 });

  const cat = await getCategoryById(id).catch(() => null);
  if (!cat) return NextResponse.json({ error: "Category not found." }, { status: 404 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json(
      { error: "No file provided. Include a 'file' field." },
      { status: 400 },
    );
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "File too large. Max 10 MB." }, { status: 413 });
  }

  const upstream = new FormData();
  upstream.append("image", file, (file as File).name ?? "category.jpg");

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(`${IMG_BASE_URL}/upload.php`, {
      method: "POST",
      headers: { "X-API-Key": apiKey },
      body: upstream,
    });
  } catch (err) {
    console.error("[category/image upload] Upstream fetch error:", err);
    return NextResponse.json(
      { error: "Could not reach image service. Please try again." },
      { status: 502 },
    );
  }

  if (upstreamRes.status !== 201) {
    console.error("[category/image upload] Upstream error:", upstreamRes.status);
    return NextResponse.json({ error: "Image upload failed. Please try again." }, { status: 502 });
  }

  let uploaded: { url?: string; path?: string };
  try {
    uploaded = (await upstreamRes.json()) as { url?: string; path?: string };
  } catch {
    return NextResponse.json({ error: "Invalid response from image service." }, { status: 502 });
  }

  if (!uploaded.url || !uploaded.path) {
    return NextResponse.json({ error: "Image service returned no URL/path." }, { status: 502 });
  }

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  if (cat.image_path) {
    fetch(`${IMG_BASE_URL}/delete.php`, {
      method: "POST",
      headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ path: cat.image_path }),
    }).catch(() => {
      /* ignore */
    });
  }

  try {
    await updateCategory(id, { image_url: uploaded.url, image_path: uploaded.path });
  } catch (err) {
    console.error("[category/image upload] DB update error:", err);
    return NextResponse.json({ error: "Image uploaded but DB update failed." }, { status: 500 });
  }

  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, image_url: uploaded.url, image_path: uploaded.path });
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  const apiKey = imgApiKey();
  if (!apiKey) {
    return NextResponse.json({ error: "Image service not configured." }, { status: 503 });
  }

  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid category id." }, { status: 400 });

  const cat = await getCategoryById(id).catch(() => null);
  if (!cat) return NextResponse.json({ error: "Category not found." }, { status: 404 });

  if (!cat.image_path) {
    return NextResponse.json(
      { error: "No uploaded image to delete. Legacy images are served from the server." },
      { status: 400 },
    );
  }

  try {
    await fetch(`${IMG_BASE_URL}/delete.php`, {
      method: "POST",
      headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ path: cat.image_path }),
    });
  } catch (err) {
    console.error("[category/image delete] Upstream error:", err);
  }

  await updateCategory(id, { image_url: "", image_path: null });
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
