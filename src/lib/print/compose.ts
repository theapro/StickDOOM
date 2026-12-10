import type { PrintSpec } from "@/config/print";
import { printPages, sheetDefaults } from "@/config/print";
import { fourRLayout, shiftFourR } from "./four-r";
import {
  sheetLayout,
  shiftLayout,
  type Point,
  type PreparedFace,
  type RenderSheet,
  type SheetOptions,
} from "./sheet";

export interface Faces {
  front: PreparedFace | null;
  back: PreparedFace | null;
}

export interface Correction {
  global: Point;
  perCard: ReadonlyMap<number, Point>;
}

export interface ComposeInput {
  spec: PrintSpec;
  faces: Faces;
  correction: Correction;
  /** Sheet background / band colour (hex). */
  background: string;
  crop: boolean;
}

export interface Composed {
  front: RenderSheet;
  /** Null when no back artwork was supplied. */
  back: RenderSheet | null;
  /** Cards (or big cards, in 4R) per page. */
  count: number;
  cols: number;
  rows: number;
  fits: boolean;
}

export interface A4Input extends ComposeInput {
  gapMm: number;
  bandMm: number;
  landscape: boolean;
}

export function composeA4(input: A4Input): Composed {
  const { spec, faces, correction, background, crop, gapMm, bandMm, landscape } = input;
  const { widthMm, heightMm } = printPages.a4;
  const options: SheetOptions = {
    page: landscape ? { widthMm: heightMm, heightMm: widthMm } : { widthMm, heightMm },
    gapMm,
    bandMm,
    crop,
    cropGapMm: sheetDefaults.cropGapMm,
  };

  const front = sheetLayout(spec, options, "front");
  const back = shiftLayout(sheetLayout(spec, options, "back"), correction.global, correction.perCard);

  return {
    front: {
      page: front.page,
      items: front.cells.map((cell) => ({ rect: cell, face: faces.front })),
      cropMarks: front.cropMarks,
      background: front.background ? { rect: front.background, color: background } : null,
    },
    back: faces.back
      ? {
          page: back.page,
          items: back.cells.map((cell) => ({ rect: cell, face: faces.back })),
          cropMarks: back.cropMarks,
          background: back.background ? { rect: back.background, color: background } : null,
        }
      : null,
    count: front.cells.length,
    cols: front.cols,
    rows: front.rows,
    fits: front.cells.length > 0,
  };
}

/** 4R: two big cards, three square minis cropped from the front artwork. */
export function composeFourR(input: ComposeInput): Composed {
  const { spec, faces, correction, background, crop } = input;
  const front = fourRLayout(spec, "front", crop);
  const back = shiftFourR(fourRLayout(spec, "back", crop), correction.global, correction.perCard);

  const toSheet = (layout: typeof front, face: PreparedFace | null): RenderSheet => ({
    page: layout.page,
    items: layout.items.map((item) => ({ rect: item.rect, face, cover: item.kind === "mini" })),
    cropMarks: layout.cropMarks,
    background: { rect: { x: 0, y: 0, width: layout.page.widthMm, height: layout.page.heightMm }, color: background },
  });

  return {
    front: toSheet(front, faces.front),
    back: faces.back ? toSheet(back, faces.back) : null,
    count: 2,
    cols: 2,
    rows: 1,
    fits: front.fits,
  };
}
