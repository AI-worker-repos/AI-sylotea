import { NextRequest, NextResponse } from "next/server";
import { imgApiKey } from "@/shared/config/env.server";
import { markOrderPaid } from "@/shared/db/queries";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { auditMetaFrom, writeAudit } from "@/modules/admin/audit";

const IMG_BASE_URL = "https://img.sylotea.com";
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

interface RouteContext {
  params: Promise<{ ref: string }>;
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

  const { ref } = await params;
  const orderRef = ref.toUpperCase();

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
    return NextResponse.json(
      { error: "File is too large. Maximum size is 20 MB." },
      { status: 413 },
    );
  }

  // Forward to img.sylotea.com with private visibility
  const upstream = new FormData();
  upstream.append("file", file, (file as File).name ?? "receipt.pdf");
  upstream.append("visibility", "private");

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(`${IMG_BASE_URL}/upload-file.php`, {
      method: "POST",
      headers: { "X-API-Key": apiKey },
      body: upstream,
    });
  } catch (err) {
    console.error("[receipt/upload] Upstream fetch error:", err);
    return NextResponse.json(
      { error: "Could not reach file service. Please try again." },
      { status: 502 },
    );
  }

  if (upstreamRes.status !== 201) {
    let detail = "";
    try {
      const json = (await upstreamRes.json()) as { error?: string };
      detail = json.error ?? "";
    } catch {
      /* ignore */
    }
    console.error("[receipt/upload] Upstream error:", upstreamRes.status, detail);
    return NextResponse.json(
      { error: "File upload failed. Please try again." },
      { status: 502 },
    );
  }

  let uploaded: { id?: string };
  try {
    uploaded = (await upstreamRes.json()) as { id?: string };
  } catch {
    return NextResponse.json({ error: "Invalid response from file service." }, { status: 502 });
  }

  if (!uploaded.id) {
    return NextResponse.json({ error: "File service returned no ID." }, { status: 502 });
  }

  // Persist receipt_id to DB and mark order as paid
  const paymentNote = (formData.get("payment_note") as string | null) ?? undefined;
  try {
    await markOrderPaid(orderRef, uploaded.id, paymentNote);
  } catch (err) {
    console.error("[receipt/upload] DB save error:", err);
    return NextResponse.json(
      { error: "File uploaded but could not save reference. Contact support." },
      { status: 500 },
    );
  }

  if (auth.admin.kind === "user") {
    await writeAudit({
      actorId: auth.admin.id,
      actorRole: auth.admin.role,
      actorUsername: auth.admin.username,
      action: "order.mark_paid",
      entityType: "order",
      entityId: orderRef,
      newValues: { receiptId: uploaded.id, paymentNote: paymentNote ?? null },
      status: "success",
      meta: auditMetaFrom(request.headers),
    }).catch(() => undefined);
  }

  return NextResponse.json({ ok: true, receipt_id: uploaded.id });
}
