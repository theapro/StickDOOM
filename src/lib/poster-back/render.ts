import QRCode from "qrcode";
import {
  posterBackLayout as L,
  type PosterBackContent,
  type PosterBackFonts,
  type PosterBackStyle,
} from "@/config/poster-back";

/* Icons are 24 × 24 stroke paths (Lucide-style), drawn with Path2D so they stay crisp at any DPI. */
const ICONS: Record<"globe" | "instagram" | "telegram" | "mail", string[]> = {
  globe: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20", "M2 12h20"],
  instagram: [
    "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z",
    "M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z",
    "M17.5 6.5h.01",
  ],
  telegram: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M17.2 7.2 6.8 11.4l3.4 1.3 1.3 3.5z", "M17.2 7.2l-6.4 5.5"],
  mail: ["M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M2 5.5l10 8 10-8", "M2 19l7.5-7M22 19l-7.5-7"],
};

type IconName = keyof typeof ICONS;

function drawIcon(ctx: CanvasRenderingContext2D, name: IconName, x: number, y: number, size: number, ink: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const d of ICONS[name]) ctx.stroke(new Path2D(d));
  ctx.restore();
}

/** Width of `text` with `tracking` (em) added after every glyph but the last. */
function trackedWidth(ctx: CanvasRenderingContext2D, text: string, trackingPx: number) {
  const chars = Array.from(text);
  return chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) + trackingPx * Math.max(0, chars.length - 1);
}

/** Per-glyph drawing so tracking works in every browser (canvas letterSpacing is not universal). */
function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingPx: number,
  align: "left" | "right" = "left",
) {
  ctx.textAlign = "left";
  let cursor = align === "right" ? x - trackedWidth(ctx, text, trackingPx) : x;
  for (const ch of Array.from(text)) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + trackingPx;
  }
}

export async function loadPosterFonts(fonts: PosterBackFonts) {
  if (!("fonts" in document)) return;
  await Promise.all([
    document.fonts.load(`700 expanded 100px ${fonts.display}`, "STICKDOOM©"),
    document.fonts.load(`400 100px ${fonts.sans}`, "Boring SDPS-02"),
    document.fonts.load(`italic 400 100px ${fonts.sans}`, "Some artworks"),
    document.fonts.load(`400 100px ${fonts.serif}`, "www.stickdoom.uz"),
  ]);
}

function drawQr(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, size: number, ink: string) {
  if (!url.trim()) return;
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  ctx.fillStyle = ink;
  // Integer edges so neighbouring modules never leave hairline gaps.
  const edge = (i: number) => Math.round(x + (size * i) / n);
  const edgeY = (i: number) => Math.round(y + (size * i) / n);
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (qr.modules.get(row, col)) ctx.fillRect(edge(col), edgeY(row), edge(col + 1) - edge(col), edgeY(row + 1) - edgeY(row));
    }
  }
}

/** Paints the poster back onto `canvas` at `dpi` (300 for print, ~100 for the preview). */
export async function drawPosterBack(
  canvas: HTMLCanvasElement,
  content: PosterBackContent,
  style: PosterBackStyle,
  fonts: PosterBackFonts,
  dpi: number,
) {
  await loadPosterFonts(fonts);

  const u = dpi / 25.4; // px per mm
  canvas.width = Math.round(L.page.widthMm * u);
  canvas.height = Math.round(L.page.heightMm * u);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const { ink, background } = style;
  const left = L.marginLeft * u;
  const right = (L.page.widthMm - L.marginRight) * u;

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = ink;
  ctx.textBaseline = "alphabetic";

  /* QR, top-right of the block, flush with the right margin */
  drawQr(ctx, content.qrUrl, right - L.qr.size * u, L.qr.top * u, L.qr.size * u, ink);

  /* Wordmark: sized by cap height, stretched to the measured width, © raised to cap line */
  const wm = L.wordmark;
  const wmFont = (px: number) => `700 expanded ${px}px ${fonts.display}`;
  ctx.font = wmFont(100);
  const capRatio = ctx.measureText("H").actualBoundingBoxAscent / 100 || 0.7;
  const wmSize = (wm.capHeight * u) / capRatio;
  ctx.font = wmFont(wmSize);
  const natural = ctx.measureText("STICKDOOM").width;
  const sx = Math.min(1.3, Math.max(0.75, (wm.width * u) / natural));
  ctx.save();
  ctx.translate(left, wm.baseline * u);
  ctx.scale(sx, 1);
  ctx.fillText("STICKDOOM", 0, 0);
  ctx.restore();

  ctx.font = wmFont(wmSize * wm.copyScale);
  const copyAscent = ctx.measureText("©").actualBoundingBoxAscent;
  const copyBaseline = (wm.baseline - wm.capHeight) * u + copyAscent;
  ctx.fillText("©", left + (wm.width + wm.copyGap) * u, copyBaseline);

  /* Title line: "SDPS-02 / Boring" */
  const titleText = [content.code.trim(), content.title.trim()].filter(Boolean).join(" / ");
  if (titleText) {
    ctx.font = `400 ${L.title.size * u}px ${fonts.sans}`;
    drawTracked(ctx, titleText, left, L.title.baseline * u, L.title.tracking * L.title.size * u);
  }

  /* Small print: italic note at left, credit at right */
  if (content.note.trim()) {
    ctx.font = `italic 400 ${L.note.size * u}px ${fonts.sans}`;
    drawTracked(ctx, content.note.trim(), left, L.note.baseline * u, L.note.tracking * L.note.size * u);
  }
  if (content.credit.trim()) {
    ctx.font = `400 ${L.credit.size * u}px ${fonts.sans}`;
    drawTracked(ctx, content.credit.trim(), right, L.credit.baseline * u, L.credit.tracking * L.credit.size * u, "right");
  }

  /* Contact line: icon + text pairs spread edge to edge */
  const c = L.contact;
  const items = (
    [
      { icon: "globe", text: content.website },
      { icon: "instagram", text: content.instagram },
      { icon: "telegram", text: content.telegram },
      { icon: "mail", text: content.email },
    ] as { icon: IconName; text: string }[]
  ).filter((item) => item.text.trim());

  ctx.font = `400 ${c.size * u}px ${fonts.serif}`;
  const tracking = c.tracking * c.size * u;
  const widths = items.map((item) => c.icon * u + c.iconGap * u + trackedWidth(ctx, item.text.trim(), tracking));
  const free = right - left - widths.reduce((a, b) => a + b, 0);
  const gap = items.length > 1 ? Math.max(c.minGap * u, free / (items.length - 1)) : 0;

  let cursor = left;
  items.forEach((item, index) => {
    drawIcon(ctx, item.icon, cursor, (c.baseline - c.iconLift) * u - (c.icon * u) / 2, c.icon * u, ink);
    ctx.fillStyle = ink;
    ctx.font = `400 ${c.size * u}px ${fonts.serif}`;
    drawTracked(ctx, item.text.trim(), cursor + (c.icon + c.iconGap) * u, c.baseline * u, tracking);
    cursor += widths[index] + gap;
  });
}
