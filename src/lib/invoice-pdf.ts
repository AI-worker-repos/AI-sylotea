/**
 * Generates a one-page COD invoice PDF for a SyloTea order.
 * Uses @react-pdf/renderer (no headless browser / Chromium required).
 * Returns a Uint8Array of PDF bytes ready for upload.
 *
 * Fonts: Noto Sans from fonts/ in the cPanel standalone zip.
 * Money: PDF-safe "Tk …" formatting — never use formatPrice()'s Taka glyph here.
 */

import fs from "node:fs";
import path from "node:path";
import React from "react";
import {
  Font,
  renderToBuffer,
  type DocumentProps,
} from "@react-pdf/renderer";
import { InvoiceDocument } from "@/modules/media/ui/InvoiceDocument";
import type { InvoiceOrderData } from "@/modules/media/invoice-types";

export type { InvoiceOrderData } from "@/modules/media/invoice-types";
export { formatInvoiceMoney, pdfSafeText } from "@/modules/media/invoice-types";

let fontsRegistered = false;

function resolveFontsDir(): string {
  const candidates = [
    path.join(process.cwd(), "fonts"),
    // Some cPanel layouts keep assets one level above the standalone cwd.
    path.join(process.cwd(), "..", "fonts"),
    // Retain local development support when running outside the standalone ZIP.
    path.join(process.cwd(), "public", "fonts"),
    path.join(process.cwd(), "..", "public", "fonts"),
  ];
  for (const dir of candidates) {
    const regular = path.join(dir, "NotoSans-Regular.ttf");
    const bold = path.join(dir, "NotoSans-Bold.ttf");
    if (fs.existsSync(regular) && fs.existsSync(bold)) return dir;
  }
  throw new Error(
    `Invoice fonts missing. Expected NotoSans-Regular.ttf and NotoSans-Bold.ttf under fonts/ or public/fonts (cwd=${process.cwd()}). Redeploy with make-deploy-zip so fonts are included.`,
  );
}

function registerInvoiceFonts(): void {
  if (fontsRegistered) return;

  const fontsDir = resolveFontsDir();
  Font.register({
    family: "NotoSans",
    fonts: [
      { src: path.join(fontsDir, "NotoSans-Regular.ttf"), fontWeight: 400 },
      { src: path.join(fontsDir, "NotoSans-Bold.ttf"), fontWeight: 700 },
    ],
  });
  fontsRegistered = true;
}

export async function generateInvoicePdf(order: InvoiceOrderData): Promise<Uint8Array> {
  registerInvoiceFonts();

  const element = React.createElement(InvoiceDocument, {
    order,
  }) as unknown as React.ReactElement<DocumentProps>;
  const buffer = await renderToBuffer(element);

  // renderToBuffer returns a Node Buffer; expose a plain Uint8Array for upload helpers.
  return new Uint8Array(buffer);
}
