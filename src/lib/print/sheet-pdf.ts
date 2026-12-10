import {
  PDFDocument,
  StandardFonts,
  clip,
  endPath,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
  type PDFImage,
  type PDFPage,
} from "pdf-lib";
import {
  coverRect,
  hexToRgb,
  markPieces,
  type PageSize,
  type PreparedFace,
  type Rect,
  type RenderSheet,
  type Segment,
} from "./sheet";

const PT_PER_MM = 72 / 25.4;
const MARK_WIDTH_MM = 0.1;

const pt = (mm: number) => mm * PT_PER_MM;
const color = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  return rgb(r / 255, g / 255, b / 255);
};

/** Converts a top-left millimetre rect into a PDF (bottom-left, pt) rect. */
function pdfRect(page: PageSize, rect: Rect) {
  return {
    x: pt(rect.x),
    y: pt(page.heightMm - rect.y - rect.height),
    width: pt(rect.width),
    height: pt(rect.height),
  };
}

function drawLine(page: PDFPage, sheet: PageSize, seg: Segment, hex: string, widthMm = MARK_WIDTH_MM, dash?: number[]) {
  page.drawLine({
    start: { x: pt(seg.x1), y: pt(sheet.heightMm - seg.y1) },
    end: { x: pt(seg.x2), y: pt(sheet.heightMm - seg.y2) },
    thickness: pt(widthMm),
    color: color(hex),
    dashArray: dash?.map(pt),
  });
}

async function embed(doc: PDFDocument, cache: Map<PreparedFace, PDFImage>, face: PreparedFace) {
  const known = cache.get(face);
  if (known) return known;
  const bytes = new Uint8Array(await face.blob.arrayBuffer());
  const image = face.type === "png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
  cache.set(face, image);
  return image;
}

async function drawSheet(doc: PDFDocument, cache: Map<PreparedFace, PDFImage>, sheet: RenderSheet) {
  const page = doc.addPage([pt(sheet.page.widthMm), pt(sheet.page.heightMm)]);

  if (sheet.background) {
    page.drawRectangle({ ...pdfRect(sheet.page, sheet.background.rect), color: color(sheet.background.color) });
  }

  for (const item of sheet.items) {
    const dest = pdfRect(sheet.page, item.rect);
    if (!item.face) {
      page.drawRectangle({ ...dest, color: rgb(1, 1, 1) });
      continue;
    }
    const image = await embed(doc, cache, item.face);
    if (item.cover) {
      const fit = coverRect(item.face.width, item.face.height, item.rect);
      const fitted = pdfRect(sheet.page, fit);
      page.pushOperators(pushGraphicsState(), rectangle(dest.x, dest.y, dest.width, dest.height), clip(), endPath());
      page.drawImage(image, fitted);
      page.pushOperators(popGraphicsState());
    } else {
      page.drawImage(image, dest);
    }
  }

  for (const piece of markPieces(sheet.cropMarks, sheet.background)) {
    drawLine(page, sheet.page, piece.seg, piece.color);
  }
}

/** Page 1 = fronts, page 2 = backs (when supplied). */
export async function buildSheetPdf(sheets: { front: RenderSheet; back: RenderSheet | null }) {
  const doc = await PDFDocument.create();
  doc.setTitle("StickDOOM print sheet");
  doc.setCreator("StickDOOM Studio");
  const cache = new Map<PreparedFace, PDFImage>();
  await drawSheet(doc, cache, sheets.front);
  if (sheets.back) await drawSheet(doc, cache, sheets.back);
  return doc.save();
}

/* ------------------------------------------------------------------ */
/* Alignment test                                                      */
/* ------------------------------------------------------------------ */

const SCALE_MM = 8;

/**
 * Two pages. Front: a cross and "OLD n" in every card. Back: X / Y scales (−8…+8 mm) and "ORQA n".
 * Hold both against the light; the front cross sits on the back scale at the printer's shift.
 */
export interface AlignmentCard {
  /** 0-based card number; printed as 1-based. */
  index: number;
  rect: Rect;
}

export async function buildAlignmentTestPdf(layout: { page: PageSize; front: AlignmentCard[]; back: AlignmentCard[] }) {
  const options = { page: layout.page };
  const doc = await PDFDocument.create();
  doc.setTitle("StickDOOM alignment test");
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const black = "#000000";

  const text = (page: PDFPage, value: string, xMm: number, yMm: number, size = 8, bold = false, center = false) => {
    const f = bold ? font : regular;
    const width = f.widthOfTextAtSize(value, size);
    page.drawText(value, {
      x: pt(xMm) - (center ? width / 2 : 0),
      y: pt(options.page.heightMm - yMm) - size * 0.35,
      size,
      font: f,
      color: rgb(0, 0, 0),
    });
  };

  const frame = (page: PDFPage, cell: Rect) => {
    const inset = 3;
    const l = cell.x + inset;
    const r = cell.x + cell.width - inset;
    const t = cell.y + inset;
    const b = cell.y + cell.height - inset;
    const dash = [1.2, 1];
    drawLine(page, options.page, { x1: l, y1: t, x2: r, y2: t }, black, 0.15, dash);
    drawLine(page, options.page, { x1: r, y1: t, x2: r, y2: b }, black, 0.15, dash);
    drawLine(page, options.page, { x1: r, y1: b, x2: l, y2: b }, black, 0.15, dash);
    drawLine(page, options.page, { x1: l, y1: b, x2: l, y2: t }, black, 0.15, dash);
  };

  const p1 = doc.addPage([pt(options.page.widthMm), pt(options.page.heightMm)]);
  for (const cell of layout.front.map((card) => ({ ...card.rect, index: card.index }))) {
    const cx = cell.x + cell.width / 2;
    const cy = cell.y + cell.height / 2;
    frame(p1, cell);
    drawLine(p1, options.page, { x1: cx - 6, y1: cy, x2: cx + 6, y2: cy }, black, 0.2);
    drawLine(p1, options.page, { x1: cx, y1: cy - 6, x2: cx, y2: cy + 6 }, black, 0.2);
    text(p1, `OLD ${cell.index + 1}`, cx, cell.y + 10, 9, true, true);
  }

  const p2 = doc.addPage([pt(options.page.widthMm), pt(options.page.heightMm)]);
  for (const cell of layout.back.map((card) => ({ ...card.rect, index: card.index }))) {
    const cx = cell.x + cell.width / 2;
    const cy = cell.y + cell.height / 2;
    frame(p2, cell);
    drawLine(p2, options.page, { x1: cx - SCALE_MM, y1: cy, x2: cx + SCALE_MM, y2: cy }, black, 0.15);
    drawLine(p2, options.page, { x1: cx, y1: cy - SCALE_MM, x2: cx, y2: cy + SCALE_MM }, black, 0.15);
    for (let step = -SCALE_MM; step <= SCALE_MM; step++) {
      const major = step % 2 === 0;
      const tick = major ? 1.4 : 0.8;
      drawLine(p2, options.page, { x1: cx + step, y1: cy - tick, x2: cx + step, y2: cy + tick }, black, 0.12);
      drawLine(p2, options.page, { x1: cx - tick, y1: cy + step, x2: cx + tick, y2: cy + step }, black, 0.12);
      if (major && step !== 0) {
        text(p2, String(step), cx + step, cy + 3.6, 5, false, true);
        text(p2, String(-step), cx + 4.2, cy + step, 5, false, true);
      }
    }
    text(p2, `ORQA ${cell.index + 1}`, cx, cell.y + 10, 9, true, true);
  }

  return doc.save();
}
