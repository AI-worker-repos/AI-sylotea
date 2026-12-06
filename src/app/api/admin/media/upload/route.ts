/**
 * POST /api/admin/media/upload
 * Staging upload for catalog images (no DB write).
 * Used by ProductForm create-mode (admin + manager draft) before submit.
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/modules/admin/auth";
import { canStageCatalogImage } from "@/modules/admin/permissions";
import { imgApiKey } from "@/shared/config/env.server";

const IMG_BASE_URL = "https://img.sylotea.com";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (
    auth.admin.kind !== "user" ||
    !canStageCatalogImage(auth.admin.role)
  ) {
    return NextResponse.json(
      { error: "You cannot upload product images." },
      { status: 403 },
    );
  }

  const apiKey = imgApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Image service not configured (IMG_API_KEY missing)." },
      { status: 503 },
    );
  }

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
  upstream.append("image", file, (file as File).name ?? "image.jpg");

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(`${IMG_BASE_URL}/upload.php`, {
      method: "POST",
      headers: { "X-API-Key": apiKey },
      body: upstream,
    });
  } catch (err) {
    console.error("[admin/media/upload] Upstream fetch error:", err);
    return NextResponse.json(
      { error: "Could not reach image service. Please try again." },
      { status: 502 },
    );
  }

  if (upstreamRes.status !== 201) {
    console.error("[admin/media/upload] Upstream error:", upstreamRes.status);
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

  return NextResponse.json({
    ok: true,
    image_url: uploaded.url,
    image_path: uploaded.path,
  });
}
