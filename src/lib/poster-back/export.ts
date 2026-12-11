import { posterBackLayout } from "@/config/poster-back";

const PT_PER_MM = 72 / 25.4;

export function canvasToBlob(canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg") {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed"))), type, 0.95);
  });
}

/** One A4 page holding the full-bleed raster (300 DPI PNG), so the PDF prints at exactly 210 × 297 mm. */
export async function imageBlobToPdf(png: Blob) {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle("STICKDOOM poster back");
  const widthPt = posterBackLayout.page.widthMm * PT_PER_MM;
  const heightPt = posterBackLayout.page.heightMm * PT_PER_MM;
  const page = doc.addPage([widthPt, heightPt]);
  const image = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
  page.drawImage(image, { x: 0, y: 0, width: widthPt, height: heightPt });
  return doc.save();
}

/** Safe file name part: "SDPS-02 / Boring" → "SDPS-02-Boring". */
export function slug(value: string) {
  return value
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}
