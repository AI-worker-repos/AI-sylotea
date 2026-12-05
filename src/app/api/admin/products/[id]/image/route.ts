/**
 * POST /api/admin/products/[id]/image
 * Super Admin: upload + update product row.
 * Staff: upload only (return url/path for inclusion in a change request).
 *
 * DELETE — Super Admin only (clears live image).
 */

import { NextRequest, NextResponse } from "next/server";
import { imgApiKey } from "@/shared/config/env.server";
import { getProductById, updateProduct } from "@/shared/db/queries";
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
  if (!id) return NextResponse.json({ error: "Invalid product id." }, { status: 400 });

  const product = await getProductById(id).catch(() => null);
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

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
  upstream.append("image", file, (file as File).name ?? "product.jpg");

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(`${IMG_BASE_URL}/upload.php`, {
      method: "POST",
      headers: { "X-API-Key": apiKey },
      body: upstream,
    });
  } catch (err) {
    console.error("[product/image upload] Upstream fetch error:", err);
    return NextResponse.json(
      { error: "Could not reach image service. Please try again." },
      { status: 502 },
    );
  }

  if (upstreamRes.status !== 201) {
    console.error("[product/image upload] Upstream error:", upstreamRes.status);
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

  // Staff: return URLs only — live row unchanged until an approved change request
  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  await updateProduct(id, {
    image_url: uploaded.url,
    image_path: uploaded.path,
  });

  if (product.image_path && product.image_path !== uploaded.path) {
    fetch(`${IMG_BASE_URL}/delete.php`, {
      method: "POST",
      headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ path: product.image_path }),
    }).catch((e) => console.warn("[product/image upload] Old image delete failed:", e));
  }

  return NextResponse.json({ ok: true, image_url: uploaded.url, image_path: uploaded.path });
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  const apiKey = imgApiKey();
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid product id." }, { status: 400 });

  const product = await getProductById(id).catch(() => null);
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

  if (!product.image_path) {
    return NextResponse.json(
      { error: "This product uses a legacy image that cannot be deleted via the API." },
      { status: 400 },
    );
  }

  if (apiKey) {
    try {
      await fetch(`${IMG_BASE_URL}/delete.php`, {
        method: "POST",
        headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ path: product.image_path }),
      });
    } catch (err) {
      console.warn("[product/image delete] Upstream error:", err);
    }
  }

  await updateProduct(id, { image_path: null });
  return NextResponse.json({ ok: true });
}
