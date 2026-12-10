import type { Localized } from "@/i18n/config";
import { definePack } from "@/lib/define-pack";
import type { StickerInput } from "@/lib/define-pack";

const Y2K: Localized = { uz: "Y2K", ru: "Y2K", en: "Y2K" };

function stickers(items: [file: string, name: string, alt: string][]): StickerInput[] {
  return items.map(([file, name, alt]) => ({ file, name, alt }));
}

/** Y2K (SD—05) and Y2K Aesthetic (SD—06). Ghibli stays out of the catalog. */
export const y2kPacks = [
  definePack({
    slug: "y2k",
    code: "SD—05",
    name: "Y2K",
    description: {
      uz: "O‘n sakkizta Y2K stikeri: neon bosh suyagi, tabassum, piksel kursor, simli globus va “Great Y2K vibes”. Hammasi qora fonda.",
      ru: "Восемнадцать стикеров Y2K: неоновый череп, смайл, пиксельный курсор, проволочный глобус и «Great Y2K vibes». Всё на чёрном.",
      en: "Eighteen Y2K stickers: a neon skull, a smiley, a pixel cursor, a wireframe globe and “Great Y2K vibes”, all on black.",
    },
    category: Y2K,
    price: null,
    currency: "UZS",
    uzumUrl: null,
    coverImage: null,
    featured: true,
    assets: { dir: "/sticker-packs/sd-05-y2k", width: 500, height: 500 },
    stickers: stickers([
      ["01.png", "Y2K Vibes Skull", "Gradient skull inside a circle lettered Y2K VIBES, on black"],
      ["02.png", "Contours", "Concentric wavy contour lines in cyan and purple"],
      ["03.png", "Great Y2K Vibes", "Hot pink circle with the words GREAT Y2K VIBES"],
      ["04.png", "Spiral Star", "Five-point star filled with blue and purple stripes and a spiral"],
      ["05.png", "Galaxy", "Brush-stroke galaxy in cyan and purple with small sparkles"],
      ["06.png", "Orbit", "Gradient planet with a ring and a four-point star"],
      ["07.png", "Shuriken", "Four-point throwing star in a pink, cyan and yellow gradient"],
      ["08.png", "Chrome Skull", "Liquid chrome skull on black"],
      ["09.png", "Asterisk", "Eight-point star in a pink, yellow and cyan gradient"],
      ["10.png", "Car", "Front view of a sports car in a cyan and pink gradient"],
      ["11.png", "Wire Head", "Wireframe profile of a head in cyan and pink"],
      ["12.png", "Alien", "Outline of an alien face in a cyan-to-pink gradient"],
      ["13.png", "Globe", "Wireframe globe in cyan and purple"],
      ["14.png", "Profiles", "Three head profiles in a cyan, purple and pink gradient"],
      ["15.png", "Spark", "Four-point wireframe sparkle"],
      ["16.png", "Cursor", "Pixel pointer cursor in white and pink"],
      ["17.png", "Smiley", "Gradient smiley face with its tongue out"],
      ["18.png", "Rings", "Gradient capsule beside five outline rings"],
    ]),
  }),
  definePack({
    slug: "y2k-aesthetic",
    code: "SD—06",
    name: "Y2K Aesthetic",
    description: {
      uz: "Yigirma to‘rtta yaltiroq Y2K stikeri: qopqoqli telefon, disk, yulduzli ko‘zoynak, shaxmatli oy va 2000-yillar boshidagi boshqa belgilar.",
      ru: "Двадцать четыре глянцевых стикера Y2K: раскладушка, компакт-диск, звёздные очки, клетчатая луна и другие знаки начала двухтысячных.",
      en: "Twenty-four glossy Y2K charms: a flip phone, a compact disc, star shades, a checker moon and other early-2000s icons.",
    },
    category: Y2K,
    price: null,
    currency: "UZS",
    uzumUrl: null,
    coverImage: null,
    featured: true,
    assets: { dir: "/sticker-packs/sd-06-y2k-aesthetic", width: 500, height: 500 },
    stickers: stickers([
      ["01.png", "Flip Phone", "Open pink and silver flip phone on black"],
      ["02.png", "Compact Disc", "Silver compact disc with a rainbow sheen"],
      ["03.png", "Camera", "Silver compact camera with a pink accent"],
      ["04.png", "Headphones", "Pink and cyan over-ear headphones"],
      ["05.png", "Butterfly", "Faceted pink and cyan butterfly"],
      ["06.png", "Pixel Flower", "Blocky cyan flower with a pink centre and a green stem"],
      ["07.png", "Heart", "Glossy pink heart with bubble highlights"],
      ["08.png", "Star Charm", "Hollow pink and purple star charm"],
      ["09.png", "Candy Phone", "Purple candy-bar mobile phone"],
      ["10.png", "Planner", "Open pink planner with a mint grid"],
      ["11.png", "MP3 Player", "Silver MP3 player with a pale blue screen"],
      ["12.png", "Checker Ribbon", "Folded ribbon in pink, cyan and purple checks"],
      ["13.png", "Star Shades", "Sunglasses made of two purple stars"],
      ["14.png", "Pen", "Pink, cyan and yellow ballpoint pen"],
      ["15.png", "Bubble", "Iridescent soap bubble"],
      ["16.png", "Charm Bracelet", "Silver chain bracelet with heart and star charms"],
      ["17.png", "Smile Flower", "Pixel flower with a yellow smiley face"],
      ["18.png", "Perfume", "Faceted purple perfume bottle"],
      ["19.png", "Swirl", "Pink and cyan spiral"],
      ["20.png", "Hair Clip", "Clear plastic hair clip"],
      ["21.png", "Sun", "Yellow smiley sun with a pink and cyan halo"],
      ["22.png", "Holo Star", "Iridescent five-pointed star"],
      ["23.png", "Checker Moon", "Crescent moon in pink and cyan checks, with two stars"],
      ["24.png", "Planet", "Purple planet with a cyan ring and small stars"],
    ]),
  }),
];
