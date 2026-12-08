import { locales, localizePath } from "./locales";

const base = () => process.env.NEXT_PUBLIC_SITE_URL || "https://hiper-pozuelo.vercel.app";

/** canonical + hreflang de una ruta sin prefijo (`/packs`), para Metadata.alternates. */
export function alternates(path: string, locale: string) {
  const languages: Record<string, string> = Object.fromEntries(locales.map((l) => [l, `${base()}${localizePath(path, l)}`]));
  languages["x-default"] = `${base()}${path}`;
  return { canonical: `${base()}${localizePath(path, locale)}`, languages };
}

/** Metadata de una página fija: título y descripción de `meta.pages.<key>` + hreflang. */
export async function pageMeta(params: Promise<{ locale: string }>, key: string, path: string) {
  const { getTranslations } = await import("next-intl/server");
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: `meta.pages.${key}` });
  return { title: t("title"), description: t("description"), alternates: alternates(path, locale) };
}
