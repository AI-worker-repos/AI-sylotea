/**
 * Helpers for interacting with img.sylotea.com:
 *  - uploadPrivateFile()   Upload a private file; returns the file ID.
 *  - buildSignedDownloadUrl()  Generate a time-limited HMAC download link.
 */

import crypto from "node:crypto";

const IMG_BASE_URL = "https://img.sylotea.com";
const LINK_LIFETIME_SECONDS = 300; // 5 minutes (matches existing admin download routes)

/* ─── Upload a private file ──────────────────────────────────────── */
export async function uploadPrivateFile(
  bytes: Uint8Array,
  filename: string,
  mimeType: string,
  apiKey: string,
): Promise<string> {
  if (!bytes || bytes.byteLength === 0) {
    throw new Error("uploadPrivateFile: empty file bytes");
  }
  if (!filename.trim()) {
    throw new Error("uploadPrivateFile: filename is required");
  }
  if (!apiKey) {
    throw new Error("uploadPrivateFile: API key is required");
  }

  // Copy into a plain ArrayBuffer-backed Buffer for BlobPart typing.
  const buffer = Buffer.from(bytes);
  const form = new FormData();

  // Prefer File (sets filename + type in multipart Content-Disposition) for
  // parity with the working admin receipt uploader; fall back to Blob+filename
  // on older Node runtimes that lack the File constructor.
  const part =
    typeof File !== "undefined"
      ? new File([buffer], filename, { type: mimeType })
      : new Blob([buffer], { type: mimeType });

  if (part instanceof File) {
    form.append("file", part);
  } else {
    form.append("file", part, filename);
  }
  form.append("visibility", "private");

  const res = await fetch(`${IMG_BASE_URL}/upload-file.php`, {
    method: "POST",
    headers: { "X-API-Key": apiKey },
    body: form,
  });

  if (res.status !== 201) {
    let detail = "";
    try {
      const json = (await res.json()) as { error?: string };
      detail = json.error ?? "";
    } catch {
      /* ignore */
    }
    throw new Error(
      `img.sylotea.com upload-file.php returned ${res.status}: ${detail || "(no detail)"}`,
    );
  }

  let json: { id?: string };
  try {
    json = (await res.json()) as { id?: string };
  } catch {
    throw new Error("img.sylotea.com upload-file.php returned non-JSON response");
  }
  if (!json.id) {
    throw new Error(
      `img.sylotea.com upload-file.php returned no id field (got: ${JSON.stringify(json)})`,
    );
  }
  return json.id;
}

/* ─── Build a time-limited HMAC download URL ─────────────────────── */
export function buildSignedDownloadUrl(
  fileId: string,
  apiKey: string,
  lifetimeSeconds = LINK_LIFETIME_SECONDS,
): string {
  const exp = Math.floor(Date.now() / 1000) + lifetimeSeconds;
  const sig = crypto
    .createHmac("sha256", apiKey)
    .update(`${fileId}|${exp}`)
    .digest("hex");
  const q = new URLSearchParams({ f: fileId, exp: String(exp), sig });
  return `${IMG_BASE_URL}/download.php?${q.toString()}`;
}
