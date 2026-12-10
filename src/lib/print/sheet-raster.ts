import { printSpec } from "@/config/print";
import { coverRect, markPieces, mmToPx, type PreparedFace, type RenderSheet } from "./sheet";

export type RasterFormat = "png" | "jpeg";

const MARK_WIDTH_MM = 0.1;

async function renderSheet(sheet: RenderSheet, format: RasterFormat, dpi: number) {
  const px = (mm: number) => mmToPx(mm, dpi);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(px(sheet.page.widthMm));
  canvas.height = Math.round(px(sheet.page.heightMm));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (sheet.background) {
    const { rect, color } = sheet.background;
    ctx.fillStyle = color;
    ctx.fillRect(px(rect.x), px(rect.y), px(rect.width), px(rect.height));
  }

  const bitmaps = new Map<PreparedFace, ImageBitmap>();
  try {
    for (const item of sheet.items) {
      const { rect, face } = item;
      if (!face) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px(rect.x), px(rect.y), px(rect.width), px(rect.height));
        continue;
      }
      let bitmap = bitmaps.get(face);
      if (!bitmap) {
        bitmap = await createImageBitmap(face.blob);
        bitmaps.set(face, bitmap);
      }
      ctx.imageSmoothingQuality = "high";
      if (item.cover) {
        const fit = coverRect(face.width, face.height, rect);
        ctx.save();
        ctx.beginPath();
        ctx.rect(px(rect.x), px(rect.y), px(rect.width), px(rect.height));
        ctx.clip();
        ctx.drawImage(bitmap, px(fit.x), px(fit.y), px(fit.width), px(fit.height));
        ctx.restore();
      } else {
        ctx.drawImage(bitmap, px(rect.x), px(rect.y), px(rect.width), px(rect.height));
      }
    }
  } finally {
    bitmaps.forEach((bitmap) => bitmap.close());
  }

  ctx.lineWidth = Math.max(1, px(MARK_WIDTH_MM));
  for (const { seg, color } of markPieces(sheet.cropMarks, sheet.background)) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(px(seg.x1), px(seg.y1));
    ctx.lineTo(px(seg.x2), px(seg.y2));
    ctx.stroke();
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed"))),
      `image/${format}`,
      0.95,
    );
  });
}

/** One image per page (front, then back when present). */
export async function buildSheetImages(
  sheets: { front: RenderSheet; back: RenderSheet | null },
  format: RasterFormat,
  dpi: number = printSpec.targetDpi,
) {
  const images: { side: "front" | "back"; blob: Blob }[] = [
    { side: "front", blob: await renderSheet(sheets.front, format, dpi) },
  ];
  if (sheets.back) images.push({ side: "back", blob: await renderSheet(sheets.back, format, dpi) });
  return images;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Browsers drop rapid-fire downloads, so multi-page saves are spaced 250 ms apart. */
export async function savePages(images: { side: "front" | "back"; blob: Blob }[], format: RasterFormat, base: string) {
  const ext = format === "png" ? "png" : "jpg";
  for (let i = 0; i < images.length; i++) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, 250));
    downloadBlob(images[i].blob, `${base}-${images[i].side}.${ext}`);
  }
}
