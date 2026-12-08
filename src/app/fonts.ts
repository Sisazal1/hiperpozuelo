import { Bricolage_Grotesque, Inter, Inter_Tight, Noto_Kufi_Arabic, Noto_Sans_Arabic } from "next/font/google";

// Bricolage solo tiene alfabeto latino. Cada idioma pinta con sus fuentes (globals.css, html[lang]);
// las que no son latinas van sin preload y con unicode-range, así que la web en español no las descarga.
export const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
export const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const sansCyr = Inter({ subsets: ["cyrillic"], variable: "--font-inter-cyr", display: "swap", preload: false });
export const displayCyr = Inter_Tight({ subsets: ["cyrillic"], weight: ["600", "700"], variable: "--font-intertight-cyr", display: "swap", preload: false });
export const displayAr = Noto_Kufi_Arabic({ subsets: ["arabic"], weight: ["500", "700"], variable: "--font-kufi", display: "swap", preload: false });
export const sansAr = Noto_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-noto-ar", display: "swap", preload: false });

export const fontClasses = (locale: string) =>
  [
    display.variable,
    sans.variable,
    ...(locale === "ru" ? [sansCyr.variable, displayCyr.variable] : []),
    ...(locale === "ar" ? [displayAr.variable, sansAr.variable] : []),
  ].join(" ");
