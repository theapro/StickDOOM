import { sheetDefaults, type PrintSpec } from "@/config/print";
import {
  cardDpi,
  checkCardProportions,
  detectBleed,
  isA4Page,
  proportionDiff,
  type FaceTarget,
  type FitMode,
} from "@/lib/print/sheet";

export const ARTWORK_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/** A message code plus the numbers the UI needs to fill in its wording. */
export interface ArtworkIssue {
  code: "type" | "size" | "pixels" | "decode" | "a4" | "lowDpi" | "crop" | "stretch" | "bleed";
  values?: Record<string, string | number>;
}

export interface ArtworkCheck {
  width: number;
  height: number;
  dpi: number;
  hasBleed: boolean;
  isA4: boolean;
  errors: ArtworkIssue[];
  warnings: ArtworkIssue[];
}

const empty = (errors: ArtworkIssue[]): ArtworkCheck => ({
  width: 0,
  height: 0,
  dpi: 0,
  hasBleed: false,
  isA4: false,
  errors,
  warnings: [],
});

/** Type → size → decoded pixels → proportions → DPI. A whole A4 page is accepted and converted to card size. */
export async function checkArtwork(
  file: File,
  target: FaceTarget,
  spec: Pick<PrintSpec, "targetDpi" | "minimumDpi">,
  fit: FitMode = "stretch",
): Promise<ArtworkCheck> {
  if (!ARTWORK_TYPES.includes(file.type as (typeof ARTWORK_TYPES)[number])) return empty([{ code: "type" }]);
  if (file.size > sheetDefaults.maxFileMb * 1024 * 1024) {
    return empty([{ code: "size", values: { max: sheetDefaults.maxFileMb } }]);
  }

  let width = 0;
  let height = 0;
  try {
    const bitmap = await createImageBitmap(file);
    width = bitmap.width;
    height = bitmap.height;
    bitmap.close();
  } catch {
    return empty([{ code: "decode" }]);
  }

  const hasBleed = detectBleed(width, height, target);
  const isA4 = isA4Page(width, height, target);
  const dpi = Math.round(cardDpi(width, height, target, hasBleed));
  const result: ArtworkCheck = { width, height, dpi, hasBleed, isA4, errors: [], warnings: [] };

  if (dpi < spec.minimumDpi / 2) {
    result.errors.push({ code: "pixels", values: { width, height, dpi } });
    return result;
  }
  if (dpi < spec.minimumDpi) {
    result.warnings.push({ code: "lowDpi", values: { dpi, target: spec.targetDpi } });
  }
  if (isA4) result.warnings.push({ code: "a4", values: { fit } });
  if (checkCardProportions(width, height, target) === "differs") {
    if (fit === "cover") result.warnings.push({ code: "crop" });
    if (fit === "stretch") {
      result.warnings.push({ code: "stretch", values: { pct: Math.round(proportionDiff(width, height, target) * 100) } });
    }
  }
  if (hasBleed) result.warnings.push({ code: "bleed" });
  return result;
}
