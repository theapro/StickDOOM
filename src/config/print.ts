import { MM_PER_INCH } from "@/lib/print-math";

/** Card spec in millimetres. Change the size here and every layout, mark and DPI check follows. */
export interface PrintSpec {
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  targetDpi: number;
  minimumDpi: number;
}

/** ISO ID-1 (credit-card size) business card. */
export const printSpec: PrintSpec = {
  trimWidthMm: 85.6,
  trimHeightMm: 53.98,
  bleedMm: 2,
  targetDpi: 300,
  minimumDpi: 150,
};

export const printPages = {
  a4: { widthMm: 210, heightMm: 297 },
  /** 4 × 6 in photo paper (10 × 15 cm). */
  fourR: { widthMm: 101.6, heightMm: 152.4 },
} as const;

export const sheetDefaults = {
  gapMm: 3,
  bandMm: 5,
  /** Crop marks stop this far short of the card. */
  cropGapMm: 1,
  fourRMarginMm: 5,
  fourRGapMm: 2.5,
  maxOffsetMm: 20,
  maxFileMb: 40,
} as const;

const toPx = (mm: number, dpi: number) => Math.ceil((mm / MM_PER_INCH) * dpi);

/** Artwork size, bleed included, that prints at the target DPI. */
export function recommendedArtworkPx(spec: PrintSpec) {
  return {
    width: toPx(spec.trimWidthMm + spec.bleedMm * 2, spec.targetDpi),
    height: toPx(spec.trimHeightMm + spec.bleedMm * 2, spec.targetDpi),
  };
}

/** Smallest artwork (bleed included) that still reaches the minimum DPI. */
export function minimumArtworkPx(spec: PrintSpec) {
  return {
    width: toPx(spec.trimWidthMm + spec.bleedMm * 2, spec.minimumDpi),
    height: toPx(spec.trimHeightMm + spec.bleedMm * 2, spec.minimumDpi),
  };
}
