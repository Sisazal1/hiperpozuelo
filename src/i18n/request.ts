import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

type Tree = { [k: string]: string | Tree };

// `locale` llega cuando se pide explícito (getTranslations({ locale }) en generateMetadata): usarlo evita
// leer cabeceras, que en páginas estáticas o ISR da DYNAMIC_SERVER_USAGE y un 500.
export default getRequestConfig(async ({ requestLocale, locale: explicit }) => {
  const requested = explicit ?? (await requestLocale);
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const es = (await import(`../../messages/es.json`)).default as Tree;
  if (locale === "es") return { locale, messages: es, timeZone: "Europe/Madrid" };
  const [own, catalog] = await Promise.all([
    import(`../../messages/${locale}.json`).then((m) => m.default as Tree),
    import(`../data/i18n/catalog.${locale}.json`).then((m) => m.default as Tree),
  ]);
  // Lo que falte en un idioma se muestra en español, nunca vacío.
  return { locale, messages: { ...deepMerge(es, own), catalog }, timeZone: "Europe/Madrid" };
});

function deepMerge(a: Tree, b: Tree): Tree {
  const out: Tree = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = typeof v === "object" && typeof a[k] === "object" ? deepMerge(a[k] as Tree, v) : v;
  return out;
}
