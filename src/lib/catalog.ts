import { packs as allPacks } from "@/data/packs";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { count } from "@/i18n/format";
import type { PackKind, Sticker, StickerPack } from "./types";

const seen = new Set<string>();
for (const pack of allPacks) {
  if (seen.has(pack.slug)) {
    throw new Error(`[packs] duplicate slug "${pack.slug}" in src/data/packs.ts`);
  }
  seen.add(pack.slug);
}

const packs = allPacks.filter((pack) => !pack.hidden);

const codes = new Set<string>();
for (const pack of packs) {
  if (codes.has(pack.code)) {
    throw new Error(`[packs] duplicate code "${pack.code}" in src/data/packs.ts`);
  }
  codes.add(pack.code);
}

export function getAllPacks(): StickerPack[] {
  return packs;
}

export function getPackBySlug(slug: string): StickerPack | undefined {
  return packs.find((pack) => pack.slug === slug);
}

/** Every pack, featured ones first, in catalog order within each group. */
export function getHomePacks(limit = 8): StickerPack[] {
  return [...packs.filter((pack) => pack.featured), ...packs.filter((pack) => !pack.featured)].slice(0, limit);
}

export function getCategories(locale: Locale): string[] {
  return Array.from(new Set(packs.map((pack) => pack.category[locale]))).sort((a, b) => a.localeCompare(b, locale));
}

export function getOtherPacks(slug: string, limit = 4): StickerPack[] {
  return packs.filter((pack) => pack.slug !== slug).slice(0, limit);
}

export function getItemCount(kind: PackKind): number {
  return packs.reduce((sum, pack) => sum + (pack.kind === kind ? pack.itemCount : 0), 0);
}

/** "4 packs · 76 stickers · 3 photocards", skipping kinds the catalog doesn't have. */
export function getCatalogSummary(locale: Locale, t: Dictionary): string {
  const kinds = (Object.keys(t.kinds) as PackKind[])
    .map((kind) => [kind, getItemCount(kind)] as const)
    .filter(([, n]) => n > 0)
    .map(([kind, n]) => count(locale, n, t.kinds[kind].count));
  return [count(locale, packs.length, t.common.packs), ...kinds].join(" · ");
}

export interface HeroSticker extends Sticker {
  packCode: string;
  packName: string;
}

/** Stickers for the homepage hero, taken round-robin across all sticker packs so every collection appears. */
export function getHeroStickers(limit = 18): HeroSticker[] {
  const sources = getHomePacks(Infinity).filter((pack) => pack.kind === "stickers");
  const result: HeroSticker[] = [];
  for (let round = 0; result.length < limit; round++) {
    let added = false;
    for (const pack of sources) {
      const sticker = pack.stickers[round];
      if (!sticker || result.length >= limit) continue;
      result.push({ ...sticker, packCode: pack.code, packName: pack.name });
      added = true;
    }
    if (!added) break;
  }
  return result;
}

/** "3,5 × 3,5 sm", with the locale's decimal separator. */
export function formatSize(size: StickerPack["size"], locale: Locale, unit: string): string | null {
  if (!size) return null;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return `${number.format(size.width)}\u00a0×\u00a0${number.format(size.height)}\u00a0${unit}`;
}

/** "45 000 so‘m": thousands grouped with no-break spaces, followed by the localized currency unit. */
export function formatPrice(price: number | null, unit: string): string | null {
  if (price === null) return null;
  const grouped = String(price).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  return `${grouped}\u00a0${unit}`;
}
