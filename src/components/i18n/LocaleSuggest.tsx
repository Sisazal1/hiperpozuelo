"use client";
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/routing";
import { isRtl, locales, localizePath, type Locale } from "@/i18n/locales";
import { rememberLocale } from "./LanguageSwitcher";

// Barra de primera visita: si el navegador pide otro idioma que tenemos, se propone EN ESE IDIOMA.
// Nunca redirige (Google y quien comparte un enlace ven la URL que pidieron). La elección queda en la
// cookie NEXT_LOCALE un año y la barra no vuelve. Son 8 frases cortas; no se cargan los mensajes del resto.
const COPY: Record<Exclude<Locale, "es">, [string, string, string]> = {
  en: ["This site is also available in English.", "Switch to English", "Stay in Spanish"],
  fr: ["Ce site existe aussi en français.", "Passer au français", "Rester en espagnol"],
  de: ["Diese Seite gibt es auch auf Deutsch.", "Auf Deutsch wechseln", "Auf Spanisch bleiben"],
  nl: ["Deze site is ook beschikbaar in het Nederlands.", "Naar het Nederlands", "In het Spaans blijven"],
  pt: ["Este site também está disponível em português.", "Mudar para português", "Continuar em espanhol"],
  ru: ["Этот сайт есть и на русском.", "Перейти на русский", "Остаться на испанском"],
  zh: ["本网站也有中文版。", "切换到中文", "继续使用西班牙语"],
  ar: ["هذا الموقع متاح أيضًا بالعربية.", "التبديل إلى العربية", "البقاء على الإسبانية"],
};

export default function LocaleSuggest() {
  const locale = useLocale();
  const pathname = usePathname();
  const [target, setTarget] = useState<Exclude<Locale, "es"> | null>(null);

  useEffect(() => {
    if (locale !== "es" || /(?:^|;\s*)NEXT_LOCALE=/.test(document.cookie)) return;
    const want = navigator.languages.map((l) => l.slice(0, 2).toLowerCase()).find((l) => (locales as readonly string[]).includes(l));
    if (want && want !== "es") setTarget(want as Exclude<Locale, "es">);
  }, [locale]);

  if (!target) return null;
  const [text, go, stay] = COPY[target];
  return (
    <div className="locale-suggest" role="region" aria-label={text} lang={target} dir={isRtl(target) ? "rtl" : "ltr"}>
      <p>{text}</p>
      <div>
        <a className="btn btn-primary btn-sm" href={`${localizePath(pathname, target)}${window.location.search}`} onClick={() => rememberLocale(target)}>
          {go}
        </a>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            rememberLocale("es");
            setTarget(null);
          }}
        >
          {stay}
        </button>
      </div>
    </div>
  );
}
