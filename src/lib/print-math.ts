/** Millimetres in one inch — used for DPI ↔ cm conversions. */
export const MM_PER_INCH = 25.4;

export function cmToInches(cm: number) {
  return (cm * 10) / MM_PER_INCH;
}

export function inchesToCm(inches: number) {
  return (inches * MM_PER_INCH) / 10;
}

/** Pixels needed along one edge for a print size at the given DPI. */
export function pixelsForCm(cm: number, dpi: number) {
  return Math.ceil(cmToInches(cm) * dpi);
}

/** Effective DPI when an image of `px` pixels covers `cm` centimetres. */
export function dpiForSize(px: number, cm: number) {
  if (cm <= 0 || px <= 0) return 0;
  return px / cmToInches(cm);
}

export type PaperPreset = {
  id: string;
  widthCm: number;
  heightCm: number;
};

export const PAPER_PRESETS: PaperPreset[] = [
  { id: "a4", widthCm: 21, heightCm: 29.7 },
  { id: "a3", widthCm: 29.7, heightCm: 42 },
  { id: "photo1015", widthCm: 10, heightCm: 15 },
  { id: "letter", widthCm: 21.59, heightCm: 27.94 },
];

export function fitOnSheet({
  sheetW,
  sheetH,
  itemW,
  itemH,
  gap,
  margin,
}: {
  sheetW: number;
  sheetH: number;
  itemW: number;
  itemH: number;
  gap: number;
  margin: number;
}) {
  if (itemW <= 0 || itemH <= 0 || sheetW <= 0 || sheetH <= 0) {
    return { cols: 0, rows: 0, count: 0, usedW: 0, usedH: 0, wastePct: 100 };
  }

  const usableW = Math.max(0, sheetW - margin * 2);
  const usableH = Math.max(0, sheetH - margin * 2);

  const cols = Math.floor((usableW + gap) / (itemW + gap));
  const rows = Math.floor((usableH + gap) / (itemH + gap));
  const count = Math.max(0, cols) * Math.max(0, rows);
  const usedW = cols > 0 ? cols * itemW + (cols - 1) * gap : 0;
  const usedH = rows > 0 ? rows * itemH + (rows - 1) * gap : 0;
  const usedArea = count * itemW * itemH;
  const sheetArea = sheetW * sheetH;
  const wastePct = sheetArea > 0 ? Math.max(0, 100 - (usedArea / sheetArea) * 100) : 100;

  return { cols, rows, count, usedW, usedH, wastePct };
}

export type PrintVerdict = "ready" | "ok" | "low" | "poor";

export function verdictForDpi(dpi: number): PrintVerdict {
  if (dpi >= 300) return "ready";
  if (dpi >= 250) return "ok";
  if (dpi >= 150) return "low";
  return "poor";
}
