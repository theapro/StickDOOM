import { printPages, sheetDefaults, type PrintSpec } from "@/config/print";
import type { PageSize, Point, Rect, Segment, Side } from "./sheet";

export interface FourRItem {
  rect: Rect;
  kind: "big" | "mini";
  /** big: 0–1, mini: 0–2. */
  index: number;
}

export interface FourRLayout {
  side: Side;
  page: PageSize;
  items: FourRItem[];
  cropMarks: Segment[];
  crop: boolean;
  /** False when the card is wider or taller than the 4R sheet allows. */
  fits: boolean;
  miniSize: number;
}

export function fourRMiniSize(page: PageSize = printPages.fourR) {
  return (page.widthMm - sheetDefaults.fourRMarginMm * 2 - sheetDefaults.fourRGapMm * 2) / 3;
}

/**
 * Edge ticks only in the free paper around the content. Full lines would cut through the artwork,
 * because the big cards and the minis do not share edges.
 */
function edgeTicks(rects: Rect[], page: PageSize, gap: number): Segment[] {
  if (rects.length === 0) return [];
  const top = Math.min(...rects.map((r) => r.y));
  const bottom = Math.max(...rects.map((r) => r.y + r.height));
  const ticks: Segment[] = [];

  for (const r of rects) {
    for (const y of [r.y, r.y + r.height]) {
      if (r.x - gap > 0) ticks.push({ x1: 0, y1: y, x2: r.x - gap, y2: y });
      if (r.x + r.width + gap < page.widthMm) ticks.push({ x1: r.x + r.width + gap, y1: y, x2: page.widthMm, y2: y });
    }
    if (Math.abs(r.y - top) < 1e-6 && r.y - gap > 0) {
      for (const x of [r.x, r.x + r.width]) ticks.push({ x1: x, y1: 0, x2: x, y2: r.y - gap });
    }
    if (Math.abs(r.y + r.height - bottom) < 1e-6 && bottom + gap < page.heightMm) {
      for (const x of [r.x, r.x + r.width]) ticks.push({ x1: x, y1: bottom + gap, x2: x, y2: page.heightMm });
    }
  }
  return ticks;
}

/** Two big cards (card size) on top, three square minis below. The back carries only the big cards, mirrored. */
export function fourRLayout(spec: PrintSpec, side: Side, crop: boolean, cropGapMm = sheetDefaults.cropGapMm): FourRLayout {
  const page: PageSize = printPages.fourR;
  const { fourRMarginMm: margin, fourRGapMm: gap } = sheetDefaults;
  const cw = spec.trimWidthMm;
  const ch = spec.trimHeightMm;
  const mini = fourRMiniSize(page);
  const totalH = ch * 2 + gap * 2 + mini;
  const fits = cw <= page.widthMm && totalH <= page.heightMm && mini > 0;
  const oy = (page.heightMm - totalH) / 2;
  const bigX = (page.widthMm - cw) / 2;

  const items: FourRItem[] = [0, 1].map((index) => ({
    kind: "big",
    index,
    rect: {
      // Centred, so mirroring leaves x unchanged; kept explicit to document the duplex rule.
      x: side === "back" ? page.widthMm - bigX - cw : bigX,
      y: oy + index * (ch + gap),
      width: cw,
      height: ch,
    },
  }));

  if (side === "front") {
    for (let index = 0; index < 3; index++) {
      items.push({
        kind: "mini",
        index,
        rect: { x: margin + index * (mini + gap), y: oy + ch * 2 + gap * 2, width: mini, height: mini },
      });
    }
  }

  return {
    side,
    page,
    items,
    cropMarks: crop && fits ? edgeTicks(items.map((item) => item.rect), page, cropGapMm) : [],
    crop,
    fits,
    miniSize: mini,
  };
}

export function shiftFourR(layout: FourRLayout, global: Point, perCard: ReadonlyMap<number, Point>): FourRLayout {
  const items = layout.items.map((item) => {
    const extra = item.kind === "big" ? perCard.get(item.index) : undefined;
    return {
      ...item,
      rect: {
        ...item.rect,
        x: item.rect.x + global.x + (extra?.x ?? 0),
        y: item.rect.y + global.y + (extra?.y ?? 0),
      },
    };
  });
  return {
    ...layout,
    items,
    cropMarks: layout.crop && layout.fits ? edgeTicks(items.map((item) => item.rect), layout.page, sheetDefaults.cropGapMm) : [],
  };
}
