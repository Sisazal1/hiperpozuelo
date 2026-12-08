// Idiomas de la tienda. El español no lleva prefijo en la URL; el resto sí (/en/packs…).
export const locales = ["es", "en", "fr", "de", "nl", "pt", "ru", "zh", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

/** Nombre de cada idioma en su propio idioma, en el orden del selector. */
export const localeNames: Record<Locale, string> = {
  es: "Español",
  en: "English",
  fr: "Français",
  de: "Deutsch",
  nl: "Nederlands",
  pt: "Português",
  ru: "Русский",
  zh: "中文",
  ar: "العربية",
};

/** Etiqueta BCP 47 para Intl (precios y fechas). Árabe con cifras latinas. */
export const intlLocale: Record<Locale, string> = {
  es: "es-ES",
  en: "en-GB",
  fr: "fr-FR",
  de: "de-DE",
  nl: "nl-NL",
  pt: "pt-PT",
  ru: "ru-RU",
  zh: "zh-CN",
  ar: "ar-u-nu-latn",
};

/** Etiqueta para Open Graph. */
export const ogLocale: Record<Locale, string> = {
  es: "es_ES", en: "en_GB", fr: "fr_FR", de: "de_DE", nl: "nl_NL", pt: "pt_PT", ru: "ru_RU", zh: "zh_CN", ar: "ar_AR",
};

export const isRtl = (l: string) => l === "ar";
export const isLocale = (l: string): l is Locale => (locales as readonly string[]).includes(l);

/** Ruta con el prefijo del idioma (sin prefijo en español). `path` empieza por "/". */
export const localizePath = (path: string, locale: string) =>
  locale === defaultLocale ? path : path === "/" ? `/${locale}` : `/${locale}${path}`;
