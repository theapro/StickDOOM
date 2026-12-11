import { Archivo, Noto_Sans, Noto_Serif } from "next/font/google";

// Same three roles as the printed design: extended heavy wordmark, humanist sans, serif contact line.
const display = Archivo({ subsets: ["latin"], axes: ["wdth"], preload: false });
const sans = Noto_Sans({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], preload: false });
const serif = Noto_Serif({ subsets: ["latin"], weight: "400", preload: false });

export const posterBackFontClassName = [display, sans, serif].map((font) => font.className).join(" ");

export const posterBackFontFamilies = {
  display: display.style.fontFamily,
  sans: sans.style.fontFamily,
  serif: serif.style.fontFamily,
};
