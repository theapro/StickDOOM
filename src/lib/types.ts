import type { Localized } from "@/i18n/config";

export type Currency = "UZS";

/** What a pack contains. Photocards and posters are prints, not stickers: no adhesive backing. */
export type PackKind = "stickers" | "photocards" | "posters";

export interface ImageAsset {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface Sticker extends ImageAsset {
  /** Stable identifier, unique within the whole catalog. */
  id: string;
  /** Short display name shown in galleries and the hero. */
  name: string;
  /** Print size relative to the widest sticker in its pack (1 when a pack is shown at one size). */
  scale: number;
  /** Die-cut corner radius as a fraction of the sticker width (0 = square-cut corners). */
  radius: number;
  /** Printed reverse, when the item has its own back design. Otherwise the 3D view uses a plain back. */
  back: ImageAsset | null;
}

export interface PackSpec {
  label: string;
  value: string;
}

/** A fully resolved pack, as consumed by the UI. Its items are stickers or photocards (`kind`). */
export interface StickerPack {
  id: string;
  slug: string;
  /** Short catalog code, e.g. "SD—01". */
  code: string;
  name: string;
  kind: PackKind;
  /** Kept in the data but left out of every page, listing and count. */
  hidden: boolean;
  description: Localized;
  category: Localized;
  itemCount: number;
  /** Price in whole currency units. `null` hides the price. */
  price: number | null;
  currency: Currency;
  /** Product page on Uzum Market. `null` disables purchasing. */
  uzumUrl: string | null;
  /** Optional dedicated cover. When `null`, a cover is composed from the stickers. */
  coverImage: ImageAsset | null;
  featured: boolean;
  /** What the items are printed on, e.g. "135gsm glossy photo paper". `null` when not specified. */
  material: Localized | null;
  /** Real print size of each item in centimetres. `null` when not specified. */
  size: { width: number; height: number } | null;
  specs: PackSpec[];
  stickers: Sticker[];
}
