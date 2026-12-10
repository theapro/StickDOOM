import {
  EXACT_FIT_TOLERANCE,
  detectBleed,
  mmToPx,
  orient,
  proportionDiff,
  type FaceTarget,
  type FitMode,
  type PreparedFace,
  type Side,
} from "./sheet";

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed"))), type, quality);
  });
}

/**
 * Turns an uploaded image into exactly one card face: bleed trimmed, portrait art rotated to the
 * card's orientation (front −90°, back +90°, so a flipped sheet reads upright), fitted corner to corner (or cover / contain) onto white.
 */
export async function prepareFace(
  file: File,
  side: Side,
  target: FaceTarget,
  dpi: number,
  fit: FitMode = "stretch",
): Promise<PreparedFace> {
  const bitmap = await createImageBitmap(file);
  try {
    const o = orient(bitmap.width, bitmap.height, target);

    // 1. Upright copy in the card's orientation.
    const upright = document.createElement("canvas");
    upright.width = o.w;
    upright.height = o.h;
    const uctx = upright.getContext("2d");
    if (!uctx) throw new Error("Canvas unavailable");
    uctx.fillStyle = "#ffffff";
    uctx.fillRect(0, 0, o.w, o.h);
    if (o.rotated) {
      uctx.translate(o.w / 2, o.h / 2);
      uctx.rotate(((side === "front" ? -90 : 90) * Math.PI) / 180);
      uctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    } else {
      uctx.drawImage(bitmap, 0, 0);
    }

    // 2. Trim the bleed away, then cover-fit onto a trim-sized canvas.
    let sx = 0;
    let sy = 0;
    let sw = o.w;
    let sh = o.h;
    if (detectBleed(bitmap.width, bitmap.height, target)) {
      const fullW = target.widthMm + target.bleedMm * 2;
      const fullH = target.heightMm + target.bleedMm * 2;
      sx = (o.w * target.bleedMm) / fullW;
      sy = (o.h * target.bleedMm) / fullH;
      sw = o.w - sx * 2;
      sh = o.h - sy * 2;
    }

    const width = Math.round(mmToPx(target.widthMm, dpi));
    const height = Math.round(mmToPx(target.heightMm, dpi));
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = "high";

    // Near-matching proportions (or "stretch") map the artwork corner to corner: no zoom, no crop.
    const exact = fit === "stretch" || proportionDiff(bitmap.width, bitmap.height, target) <= EXACT_FIT_TOLERANCE;
    const scale = fit === "cover" ? Math.max(width / sw, height / sh) : Math.min(width / sw, height / sh);
    const dw = exact ? width : sw * scale;
    const dh = exact ? height : sh * scale;
    ctx.drawImage(upright, sx, sy, sw, sh, (width - dw) / 2, (height - dh) / 2, dw, dh);

    const lossless = file.type === "image/png" || file.type === "image/webp";
    const type = lossless ? "png" : "jpeg";
    const blob = await canvasBlob(out, `image/${type}`, 0.95);
    return { blob, url: URL.createObjectURL(blob), type, rotated: o.rotated, width, height };
  } finally {
    bitmap.close();
  }
}
