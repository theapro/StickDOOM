import type { PrintSpec } from "@/config/print";
import { MM_PER_INCH } from "@/lib/print-math";

/* Everything here is in millimetres. Only the PDF / canvas renderers convert to pt / px. */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type Side = "front" | "back";

export interface PageSize {
  widthMm: number;
  heightMm: number;
}

/** What one artwork is prepared for: trim size plus the bleed it may carry. */
export interface FaceTarget {
  widthMm: number;
  heightMm: number;
  bleedMm: number;
}

export interface PreparedFace {
  blob: Blob;
  url: string;
  type: "png" | "jpeg";
  rotated: boolean;
  width: number;
  height: number;
}

export interface Cell extends Rect {
  /** Card number (row-major on the front). The back keeps the same number so a card matches its reverse. */
  index: number;
  /** Visual column / row on this side (the back is mirrored). */
  col: number;
  row: number;
}

export interface SheetOptions {
  page: PageSize;
  gapMm: number;
  bandMm: number;
  crop: boolean;
  cropGapMm: number;
}

export interface SheetLayout {
  side: Side;
  page: PageSize;
  cols: number;
  rows: number;
  cells: Cell[];
  cropMarks: Segment[];
  crop: boolean;
  cropGapMm: number;
  background: Rect | null;
}

/** What the PDF, raster and SVG renderers all draw. */
export interface RenderItem {
  rect: Rect;
  face: PreparedFace | null;
  /** Cover-fit and clip instead of stretching (used for the square minis on 4R). */
  cover?: boolean;
}

export interface RenderSheet {
  page: PageSize;
  items: RenderItem[];
  cropMarks: Segment[];
  background: { rect: Rect; color: string } | null;
}

export const targetOf = (spec: PrintSpec): FaceTarget => ({
  widthMm: spec.trimWidthMm,
  heightMm: spec.trimHeightMm,
  bleedMm: spec.bleedMm,
});

export const mmToPx = (mm: number, dpi: number) => (mm / MM_PER_INCH) * dpi;

/* ------------------------------------------------------------------ */
/* Grid                                                                */
/* ------------------------------------------------------------------ */

export function fitCount(pageMm: number, cardMm: number, gapMm: number, bandMm: number) {
  if (cardMm <= 0) return 0;
  return Math.max(0, Math.floor((pageMm - bandMm * 2 + gapMm) / (cardMm + gapMm)));
}

export function sheetLayout(spec: PrintSpec, options: SheetOptions, side: Side): SheetLayout {
  const { page, gapMm, bandMm } = options;
  const cw = spec.trimWidthMm;
  const ch = spec.trimHeightMm;
  const cols = fitCount(page.widthMm, cw, gapMm, bandMm);
  const rows = fitCount(page.heightMm, ch, gapMm, bandMm);
  const blockW = cols > 0 ? cols * cw + (cols - 1) * gapMm : 0;
  const blockH = rows > 0 ? rows * ch + (rows - 1) * gapMm : 0;
  const ox = (page.widthMm - blockW) / 2;
  const oy = (page.heightMm - blockH) / 2;

  const cells: Cell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = ox + col * (cw + gapMm);
      // Duplex "flip on long edge": columns mirror left ↔ right so the back lands behind its front.
      cells.push({
        index: row * cols + col,
        col: side === "back" ? cols - 1 - col : col,
        row,
        x: side === "back" ? page.widthMm - x - cw : x,
        y: oy + row * (ch + gapMm),
        width: cw,
        height: ch,
      });
    }
  }

  const background: Rect | null =
    cols * rows === 0
      ? null
      : {
          x: Math.max(0, ox - bandMm),
          y: Math.max(0, oy - bandMm),
          width: Math.min(page.widthMm, blockW + bandMm * 2),
          height: Math.min(page.heightMm, blockH + bandMm * 2),
        };

  return {
    side,
    page,
    cols,
    rows,
    cells,
    cropMarks: options.crop ? cropMarksFor(cells, cols, rows, page, options.cropGapMm) : [],
    crop: options.crop,
    cropGapMm: options.cropGapMm,
    background,
  };
}

/**
 * Lines run from the page edge to just short of the first / last card, through every card edge.
 * They follow the actual (possibly shifted) cells, so a corrected back side keeps its marks on the cards.
 */
export function cropMarksFor(
  cells: Cell[],
  cols: number,
  rows: number,
  page: PageSize,
  gap: number,
): Segment[] {
  if (cols === 0 || rows === 0) return [];
  const at = (row: number, col: number) => cells.find((cell) => cell.row === row && cell.col === col);
  const marks: Segment[] = [];

  for (let col = 0; col < cols; col++) {
    const top = at(0, col);
    const bottom = at(rows - 1, col);
    if (top) {
      for (const x of [top.x, top.x + top.width]) marks.push({ x1: x, y1: 0, x2: x, y2: top.y - gap });
    }
    if (bottom) {
      for (const x of [bottom.x, bottom.x + bottom.width]) {
        marks.push({ x1: x, y1: bottom.y + bottom.height + gap, x2: x, y2: page.heightMm });
      }
    }
  }
  for (let row = 0; row < rows; row++) {
    const left = at(row, 0);
    const right = at(row, cols - 1);
    if (left) {
      for (const y of [left.y, left.y + left.height]) marks.push({ x1: 0, y1: y, x2: left.x - gap, y2: y });
    }
    if (right) {
      for (const y of [right.y, right.y + right.height]) {
        marks.push({ x1: right.x + right.width + gap, y1: y, x2: page.widthMm, y2: y });
      }
    }
  }
  return marks.filter((mark) => Math.hypot(mark.x2 - mark.x1, mark.y2 - mark.y1) > 0.2);
}

/** Printer correction for the back side: one shift for the whole sheet plus an optional shift per card. */
export function shiftLayout(
  layout: SheetLayout,
  global: Point,
  perCard: ReadonlyMap<number, Point>,
): SheetLayout {
  const cells = layout.cells.map((cell) => {
    const extra = perCard.get(cell.index);
    return { ...cell, x: cell.x + global.x + (extra?.x ?? 0), y: cell.y + global.y + (extra?.y ?? 0) };
  });
  return {
    ...layout,
    cells,
    background: layout.background
      ? { ...layout.background, x: layout.background.x + global.x, y: layout.background.y + global.y }
      : null,
    cropMarks: layout.crop ? cropMarksFor(cells, layout.cols, layout.rows, layout.page, layout.cropGapMm) : [],
  };
}

/* ------------------------------------------------------------------ */
/* Crop-mark colours                                                   */
/* ------------------------------------------------------------------ */

export function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.replace(/./g, (c) => c + c) : clean.padEnd(6, "0");
  const value = Number.parseInt(full.slice(0, 6), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

/** Black on light backgrounds, white on dark ones. */
export function contrastColor(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? "#000000" : "#ffffff";
}

/** Splits an axis-aligned segment into the part inside `rect` and the parts outside it. */
export function splitSegment(seg: Segment, rect: Rect): { inside: Segment | null; outside: Segment[] } {
  const vertical = Math.abs(seg.x1 - seg.x2) < 1e-9;
  const fixed = vertical ? seg.x1 : seg.y1;
  const a = vertical ? Math.min(seg.y1, seg.y2) : Math.min(seg.x1, seg.x2);
  const b = vertical ? Math.max(seg.y1, seg.y2) : Math.max(seg.x1, seg.x2);
  const fixedMin = vertical ? rect.x : rect.y;
  const fixedMax = fixedMin + (vertical ? rect.width : rect.height);
  const runMin = vertical ? rect.y : rect.x;
  const runMax = runMin + (vertical ? rect.height : rect.width);
  const make = (from: number, to: number): Segment =>
    vertical ? { x1: fixed, y1: from, x2: fixed, y2: to } : { x1: from, y1: fixed, x2: to, y2: fixed };

  if (fixed < fixedMin || fixed > fixedMax) return { inside: null, outside: [seg] };
  const from = Math.max(a, runMin);
  const to = Math.min(b, runMax);
  if (from >= to) return { inside: null, outside: [seg] };

  const outside: Segment[] = [];
  if (from - a > 1e-6) outside.push(make(a, from));
  if (b - to > 1e-6) outside.push(make(to, b));
  return { inside: make(from, to), outside };
}

/** Crop marks coloured for what they sit on: black on paper, contrasting where they cross the background. */
export function markPieces(marks: Segment[], background: { rect: Rect; color: string } | null) {
  const pieces: { seg: Segment; color: string }[] = [];
  for (const seg of marks) {
    if (!background) {
      pieces.push({ seg, color: "#000000" });
      continue;
    }
    const { inside, outside } = splitSegment(seg, background.rect);
    for (const part of outside) pieces.push({ seg: part, color: "#000000" });
    if (inside) pieces.push({ seg: inside, color: contrastColor(background.color) });
  }
  return pieces;
}

/* ------------------------------------------------------------------ */
/* Artwork geometry                                                    */
/* ------------------------------------------------------------------ */

/** Orients an image to the target: portrait artwork on a landscape card (or the reverse) is rotated. */
export function orient(w: number, h: number, target: FaceTarget) {
  const rotated = target.widthMm !== target.heightMm && h > w === target.widthMm >= target.heightMm;
  return rotated ? { w: h, h: w, rotated } : { w, h, rotated };
}

/** True when the image proportions are closer to trim + bleed than to trim alone. */
export function detectBleed(w: number, h: number, target: FaceTarget) {
  const o = orient(w, h, target);
  const trim = target.widthMm / target.heightMm;
  const bleed = (target.widthMm + target.bleedMm * 2) / (target.heightMm + target.bleedMm * 2);
  if (Math.abs(bleed - trim) < 0.004) return false;
  const ratio = o.w / o.h;
  // Artwork that matches neither proportion (e.g. a whole A4 page) has no bleed to trim.
  // Strict on purpose: trimming bleed that is not there would zoom the design in.
  return Math.abs(ratio - bleed) / bleed < 0.01 && Math.abs(ratio - bleed) < Math.abs(ratio - trim);
}

/**
 * "stretch" maps the image corner to corner onto the card (no zoom, no crop);
 * "cover" fills the card and crops the overflow; "contain" keeps the whole image with white margins.
 */
export type FitMode = "stretch" | "cover" | "contain";

/** Relative difference between the artwork's proportions and the card's (trim or trim + bleed, whichever is closer). */
export function proportionDiff(w: number, h: number, target: FaceTarget) {
  const o = orient(w, h, target);
  const ratio = o.w / o.h;
  const trim = target.widthMm / target.heightMm;
  const bleed = (target.widthMm + target.bleedMm * 2) / (target.heightMm + target.bleedMm * 2);
  return Math.min(Math.abs(ratio - trim) / trim, Math.abs(ratio - bleed) / bleed);
}

/** Below this the artwork is mapped exactly corner to corner whatever the fit mode: the difference is invisible. */
export const EXACT_FIT_TOLERANCE = 0.02;

/** DPI of the image once printed at card size (the lower of the two axes). */
export function cardDpi(w: number, h: number, target: FaceTarget, bleed = detectBleed(w, h, target)) {
  const o = orient(w, h, target);
  const extra = bleed ? target.bleedMm * 2 : 0;
  return Math.min(
    o.w / ((target.widthMm + extra) / MM_PER_INCH),
    o.h / ((target.heightMm + extra) / MM_PER_INCH),
  );
}

const A4_RATIO = 297 / 210;

/** True when a whole A4 page (either orientation) was uploaded for a card that is not A4-shaped itself. */
export function isA4Page(w: number, h: number, target: FaceTarget) {
  const long = Math.max(w, h) / Math.min(w, h);
  const targetLong = Math.max(target.widthMm, target.heightMm) / Math.min(target.widthMm, target.heightMm);
  return Math.abs(long - A4_RATIO) / A4_RATIO < 0.03 && Math.abs(targetLong - A4_RATIO) / A4_RATIO > 0.06;
}

/** "differs": proportions are off enough that stretching distorts, cover cuts edges, contain adds margins. */
export function checkCardProportions(w: number, h: number, target: FaceTarget): "ok" | "differs" {
  return proportionDiff(w, h, target) > EXACT_FIT_TOLERANCE ? "differs" : "ok";
}

/** Rect that covers `dest` with an image of the given size, centred; the overflow gets cropped. */
export function coverRect(srcW: number, srcH: number, dest: Rect): Rect {
  const scale = Math.max(dest.width / srcW, dest.height / srcH);
  const width = srcW * scale;
  const height = srcH * scale;
  return { x: dest.x + (dest.width - width) / 2, y: dest.y + (dest.height - height) / 2, width, height };
}
