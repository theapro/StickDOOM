/**
 * Layout of the STICKDOOM A4 poster back, measured from the approved reference design.
 * Everything is in millimetres on a 210 × 297 mm page; the renderer converts to pixels.
 */
export const posterBackLayout = {
  page: { widthMm: 210, heightMm: 297 },
  marginLeft: 9.3,
  marginRight: 8.2,

  qr: { size: 19.8, top: 243 },

  wordmark: {
    /** Cap height of STICKDOOM. */
    capHeight: 9,
    baseline: 252.6,
    /** Width of the letters alone, © excluded. */
    width: 88.4,
    copyGap: 0.6,
    copyScale: 0.8,
  },

  title: { baseline: 260.3, size: 4.9, tracking: 0.03 },
  note: { baseline: 276.9, size: 3.5, tracking: 0.03 },
  credit: { baseline: 276.9, size: 3.4, tracking: 0.045 },
  contact: { baseline: 288.5, size: 3.9, tracking: 0.1, icon: 4.6, iconGap: 1.8, iconLift: 1.5, minGap: 3 },
} as const;

export const posterBackDefaults = {
  code: "SDPS-02",
  title: "Boring",
  note: "Some artworks are inspired by visual references on pinterest",
  credit: "Art directed by apro",
  website: "www.stickdoom.uz",
  instagram: "stickdoomuz",
  telegram: "stickdoomuz",
  email: "stickdoomuz@gmail.com",
  qrUrl: "https://www.stickdoom.uz",
  ink: "#000000",
  background: "#ffffff",
};

export type PosterBackContent = Pick<
  typeof posterBackDefaults,
  "code" | "title" | "note" | "credit" | "website" | "instagram" | "telegram" | "email" | "qrUrl"
>;

export interface PosterBackStyle {
  ink: string;
  background: string;
}

/** Canvas font-family strings (from next/font) for the three roles of the design. */
export interface PosterBackFonts {
  /** Extended heavy grotesque for the STICKDOOM wordmark. */
  display: string;
  /** Humanist sans for the title and small print. */
  sans: string;
  /** Serif for the contact line. */
  serif: string;
}
