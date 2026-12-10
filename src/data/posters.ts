import type { Localized } from "@/i18n/config";
import { definePack, type StickerInput } from "@/lib/define-pack";

const PAPER: Localized = {
  uz: "premium mat qog‘oz, 300 g/m²",
  ru: "премиальная матовая бумага 300 г/м²",
  en: "premium matte 300gsm paper",
};

const CARS: Localized = { uz: "Avtomobillar", ru: "Автомобили", en: "Cars" };
const WORDS: Localized = { uz: "Motivatsiya", ru: "Мотивация", en: "Motivation" };

const A4 = { width: 21, height: 29.7 };
const PX = { width: 2480, height: 3508 };

/**
 * One product per poster, so each design has its own page.
 * Text posters use the code printed on the back (SDPS—01 … SDPS—10) and flip to that back in 3D.
 */
function poster(input: {
  slug: string;
  code: string;
  name: string;
  description: Localized;
  category: Localized;
  dir: string;
  file: string;
  alt: string;
  width?: number;
  height?: number;
  backFile?: string;
}) {
  const sticker: StickerInput = {
    file: input.file,
    name: input.name,
    alt: input.alt,
    width: input.width,
    height: input.height,
    backFile: input.backFile,
    backAlt: input.backFile
      ? `Back of the ${input.name} poster: the STICKDOOM mark, the code ${input.code.replace("—", "-")} and a QR code on white`
      : undefined,
  };
  return definePack({
    slug: input.slug,
    code: input.code,
    name: input.name,
    kind: "posters",
    description: input.description,
    category: input.category,
    price: null,
    uzumUrl: null,
    material: PAPER,
    size: A4,
    assets: {
      dir: input.dir,
      width: input.width ?? PX.width,
      height: input.height ?? PX.height,
    },
    stickers: [sticker],
  });
}

const back = (file: string) => `back/${file}`;

export const posterPacks = [
  poster({
    slug: "bmw-m5-e39",
    code: "SDPC—01",
    name: "BMW M5 (E39)",
    category: CARS,
    dir: "/posters/cars",
    file: "bmw-m5-e39.png",
    description: {
      uz: "BMW M5 (E39) ning A4 posteri: kulrang sedan, asboblar paneli va M5 nishoni krem fonda.",
      ru: "Постер A4 с BMW M5 (E39): серый седан, приборная панель и шильдик M5 на кремовом фоне.",
      en: "An A4 poster of the BMW M5 (E39): the grey sedan, its gauges and the M5 badge on a cream sheet.",
    },
    alt: "Editorial poster of a grey BMW M5 E39 sedan with three detail panels and a spec line on cream",
  }),
  poster({
    slug: "bmw-m3-e46",
    code: "SDPC—02",
    name: "BMW M3 (E46)",
    category: CARS,
    dir: "/posters/cars",
    file: "bmw-m3-e46.png",
    description: {
      uz: "Oq BMW M3 (E46) ning tahririy A4 posteri: detallar va model yillari bilan.",
      ru: "Редакционный постер A4 с белым BMW M3 (E46): крупные детали и годы выпуска.",
      en: "An editorial A4 poster of the white BMW M3 (E46), with detail panels and the model years.",
    },
    alt: "Editorial poster of a white BMW M3 E46 with detail panels of the wheel, cabin and tail on cream",
  }),
  poster({
    slug: "cadillac-escalade-2026",
    code: "SDPC—03",
    name: "Cadillac Escalade",
    category: CARS,
    dir: "/posters/cars",
    file: "cadillac-escalade-2026.png",
    width: 1055,
    height: 1491,
    description: {
      uz: "Oq Cadillac Escalade 2026 ning tahririy A4 posteri.",
      ru: "Редакционный постер A4 с белым Cadillac Escalade 2026.",
      en: "An editorial A4 poster of the white Cadillac Escalade 2026.",
    },
    alt: "Editorial poster of a white Cadillac Escalade with three detail panels on cream",
  }),
  poster({
    slug: "ferrari-f40",
    code: "SDPC—04",
    name: "Ferrari F40",
    category: CARS,
    dir: "/posters/cars",
    file: "ferrari-f40.png",
    description: {
      uz: "Qizil fondagi Ferrari F40 posteri, 1987–1992: yugurayotgan ot va qisqa xususiyatlar.",
      ru: "Красный постер Ferrari F40, 1987–1992: гарцующий конь и строка характеристик.",
      en: "A red A4 poster of the Ferrari F40, 1987–1992, with the prancing horse and a spec line.",
    },
    alt: "Red poster of a Ferrari F40 with a large F40 wordmark, the prancing horse and the years 1987 to 1992",
  }),
  poster({
    slug: "ferrari-f40-spec",
    code: "SDPC—05",
    name: "Ferrari F40 Spec",
    category: CARS,
    dir: "/posters/cars",
    file: "ferrari-f40-spec.png",
    description: {
      uz: "Ferrari F40 ning krem fondagi tahririy A4 posteri: dvigatel, salon va orqa qism.",
      ru: "Кремовый редакционный постер A4 Ferrari F40: двигатель, салон и корма.",
      en: "A cream editorial A4 poster of the Ferrari F40, with the engine, the cabin and the tail.",
    },
    alt: "Cream editorial poster of a red Ferrari F40 with panels of the engine, steering wheel and tail",
  }),
  poster({
    slug: "honda-nsx",
    code: "SDPC—06",
    name: "Honda NSX",
    category: CARS,
    dir: "/posters/cars",
    file: "honda-nsx.png",
    description: {
      uz: "Qora Honda NSX ning tahririy A4 posteri.",
      ru: "Редакционный постер A4 с чёрной Honda NSX.",
      en: "An editorial A4 poster of the black Honda NSX.",
    },
    alt: "Editorial poster of a black Honda NSX with detail panels and a Japanese legend line on cream",
  }),
  poster({
    slug: "koenigsegg-jesko",
    code: "SDPC—07",
    name: "Koenigsegg Jesko",
    category: CARS,
    dir: "/posters/cars",
    file: "koenigsegg-jesko.png",
    description: {
      uz: "Oq Koenigsegg Jesko Absolut ning tahririy A4 posteri.",
      ru: "Редакционный постер A4 с белым Koenigsegg Jesko Absolut.",
      en: "An editorial A4 poster of the white Koenigsegg Jesko Absolut.",
    },
    alt: "Editorial poster of a white Koenigsegg Jesko Absolut with three detail panels on cream",
  }),
  poster({
    slug: "nissan-gt-r",
    code: "SDPC—08",
    name: "Nissan GT-R",
    category: CARS,
    dir: "/posters/cars",
    file: "nissan-gt-r.png",
    description: {
      uz: "Kumush Nissan GT-R (R35) ning tahririy A4 posteri.",
      ru: "Редакционный постер A4 с серебристым Nissan GT-R (R35).",
      en: "An editorial A4 poster of the silver Nissan GT-R (R35).",
    },
    alt: "Editorial poster of a silver Nissan GT-R R35 with a large GT-R wordmark on cream",
  }),
  poster({
    slug: "porsche-911-gt3",
    code: "SDPC—09",
    name: "Porsche 911 GT3",
    category: CARS,
    dir: "/posters/cars",
    file: "porsche-911-gt3.png",
    description: {
      uz: "Kulrang Porsche 911 GT3 ning tahririy A4 posteri.",
      ru: "Редакционный постер A4 с серым Porsche 911 GT3.",
      en: "An editorial A4 poster of the grey Porsche 911 GT3.",
    },
    alt: "Editorial poster of a grey Porsche 911 GT3 with detail panels and a GT3 wordmark on cream",
  }),
  poster({
    slug: "toyota-supra-mk4",
    code: "SDPC—10",
    name: "Toyota Supra MK4",
    category: CARS,
    dir: "/posters/cars",
    file: "toyota-supra-mk4.png",
    description: {
      uz: "Oq Toyota Supra MK4 ning tahririy A4 posteri.",
      ru: "Редакционный постер A4 с белой Toyota Supra MK4.",
      en: "An editorial A4 poster of the white Toyota Supra MK4.",
    },
    alt: "Editorial poster of a white Toyota Supra MK4 with detail panels and a script Supra wordmark on cream",
  }),
  poster({
    slug: "chaos",
    code: "SDPS—01",
    name: "Chaos",
    category: WORDS,
    dir: "/posters/texts",
    file: "chaos.jpg",
    backFile: back("chaos.jpg"),
    description: {
      uz: "A4 poster. CHAOS so‘zi oq varaqda qora mo‘yqalam yozuvi bilan.",
      ru: "Постер A4. Слово CHAOS чёрной кистью на белом листе.",
      en: "An A4 poster. The word Chaos in black brush lettering on white.",
    },
    alt: "White poster with the word CHAOS in rough black brush letters",
  }),
  poster({
    slug: "boring",
    code: "SDPS—02",
    name: "Boring",
    category: WORDS,
    dir: "/posters/texts",
    file: "boring.jpg",
    backFile: back("boring.jpg"),
    description: {
      uz: "A4 poster. BORING so‘zi oq varaq bo‘ylab og‘ir qora harflar bilan cho‘zilgan.",
      ru: "Постер A4. BORING вытянут вниз по белому листу тяжёлыми чёрными буквами.",
      en: "An A4 poster. BORING stretched down a white sheet in heavy black letters.",
    },
    alt: "White poster with the word BORING in tall condensed black letters",
  }),
  poster({
    slug: "ball-8",
    code: "SDPS—03",
    name: "Ball 8",
    category: WORDS,
    dir: "/posters/texts",
    file: "ball-8.jpg",
    backFile: back("ball-8.jpg"),
    description: {
      uz: "A4 poster. Sariq fonda sakkizinchi shar.",
      ru: "Постер A4. Восьмой шар на жёлтом поле.",
      en: "An A4 poster of an 8-ball on a yellow field.",
    },
    alt: "Yellow poster with a black 8-ball cropped at the bottom edge",
  }),
  poster({
    slug: "get-better",
    code: "SDPS—04",
    name: "Get Better",
    category: WORDS,
    dir: "/posters/texts",
    file: "get-better.jpg",
    backFile: back("get-better.jpg"),
    description: {
      uz: "A4 poster. GET BETTER EVERY DAY — tutunli qora harflar oq fonda.",
      ru: "Постер A4. GET BETTER EVERY DAY дымчатыми чёрными буквами на белом.",
      en: "An A4 poster. GET BETTER EVERY DAY in smoky black letters on white.",
    },
    alt: "White poster with the words GET BETTER EVERY DAY in soft smoky black type",
  }),
  poster({
    slug: "the-star",
    code: "SDPS—05",
    name: "The Star",
    category: WORDS,
    dir: "/posters/texts",
    file: "the-star.jpg",
    backFile: back("the-star.jpg"),
    description: {
      uz: "A4 poster. I AM THE STAR — qora osmonda kumush yozuv.",
      ru: "Постер A4. I AM THE STAR хромированной вязью на чёрном небе.",
      en: "An A4 poster. I AM THE STAR in chrome script on a black sky.",
    },
    alt: "Black poster with a chrome star and the words I AM THE STAR",
  }),
  poster({
    slug: "hope",
    code: "SDPS—06",
    name: "Hope",
    category: WORDS,
    dir: "/posters/texts",
    file: "hope.jpg",
    backFile: back("hope.jpg"),
    description: {
      uz: "A4 poster. Yashil yorug‘likdagi ko‘z, qorachig‘ida HOPE so‘zi.",
      ru: "Постер A4. Глаз в зелёном свете, в зрачке — слово HOPE.",
      en: "An A4 poster of a green-lit eye with the word HOPE in the iris.",
    },
    alt: "Close-up of an eye lit in green, with the word HOPE in the iris",
  }),
  poster({
    slug: "point-of-view",
    code: "SDPS—07",
    name: "Point of View",
    category: WORDS,
    dir: "/posters/texts",
    file: "point-of-view.jpg",
    backFile: back("point-of-view.jpg"),
    description: {
      uz: "A4 poster. From another point of view — yupqa qora ramka ichida, oq fonda.",
      ru: "Постер A4. From another point of view в тонкой чёрной рамке на белом.",
      en: "An A4 poster. From another point of view, set in a thin black frame on white.",
    },
    alt: "White poster with the words From another point of view inside a thin black frame",
  }),
  poster({
    slug: "focus",
    code: "SDPS—08",
    name: "Focus",
    category: WORDS,
    dir: "/posters/texts",
    file: "focus.jpg",
    backFile: back("focus.jpg"),
    description: {
      uz: "A4 poster. FOCUS — qora fonda qizil va moviy siljishli baland oq harflar.",
      ru: "Постер A4. FOCUS высокими белыми буквами со сдвигом красного и голубого на чёрном.",
      en: "An A4 poster. FOCUS in tall white letters with a red and cyan offset on black.",
    },
    alt: "Black poster with the word FOCUS in tall white letters split by a red and cyan offset",
  }),
  poster({
    slug: "nothing",
    code: "SDPS—09",
    name: "Nothing",
    category: WORDS,
    dir: "/posters/texts",
    file: "nothing.jpg",
    backFile: back("nothing.jpg"),
    description: {
      uz: "A4 poster. The weight of doing NOTHING — qizil va qora rangda.",
      ru: "Постер A4. The weight of doing NOTHING, красным и чёрным.",
      en: "An A4 poster. The weight of doing NOTHING, in red and black.",
    },
    alt: "Red and black poster with an eye and the words The weight of doing NOTHING",
  }),
  poster({
    slug: "dont-overthink",
    code: "SDPS—10",
    name: "Don’t Overthink It",
    category: WORDS,
    dir: "/posters/texts",
    file: "dont-overthink.jpg",
    backFile: back("dont-overthink.jpg"),
    description: {
      uz: "A4 poster. dont overthink it — qizil quyosh ostidagi figura.",
      ru: "Постер A4. dont overthink it: фигура под красным солнцем.",
      en: "An A4 poster. dont overthink it, with a figure under a red sun.",
    },
    alt: "Poster of a seated figure under a red sun with the words dont overthink it",
  }),
];
