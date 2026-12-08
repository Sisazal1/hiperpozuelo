"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronDown, Globe } from "lucide-react";
import { usePathname } from "@/i18n/routing";
import { isRtl, localeNames, locales, localizePath, type Locale } from "@/i18n/locales";

export const rememberLocale = (l: string) => {
  document.cookie = `NEXT_LOCALE=${l}; max-age=31536000; path=/; samesite=lax`;
};

/**
 * Selector de idioma sin banderas (un idioma no es un país). Cada opción va escrita en su idioma, con
 * su `lang` (y `dir` en árabe) para que el lector de pantalla la pronuncie bien. Cambiar de idioma
 * conserva la página y la consulta; cesta y favoritos viven en localStorage y no se tocan.
 * variant: "nav" (botón compacto ES ▾), "drawer" (fila «Idioma · Español») y "footer".
 */
export default function LanguageSwitcher({ variant = "nav" }: { variant?: "nav" | "drawer" | "footer" }) {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const t = useTranslations("lang");
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();

  const items = () => Array.from(list.current?.querySelectorAll<HTMLAnchorElement>("a") ?? []);
  const close = (focus = true) => {
    setOpen(false);
    if (focus) button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    // Al abrir, el foco va al idioma actual.
    requestAnimationFrame(() => items()[locales.indexOf(locale)]?.focus());
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!list.current?.parentElement?.contains(t) && !button.current?.contains(t)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onKey = (e: React.KeyboardEvent) => {
    const all = items();
    const i = all.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = e.key === "ArrowDown" ? (i + 1) % all.length : (i - 1 + all.length) % all.length;
      all[n]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      all[e.key === "Home" ? 0 : all.length - 1]?.focus();
    } else if (e.key === "Tab") close(false);
  };

  // El nombre accesible empieza por el texto visible (WCAG 2.5.3, «label in name»).
  const visible = variant === "nav" ? locale.toUpperCase() : `${t("title")} · ${localeNames[locale]}`;
  const href = (l: string) => `${localizePath(pathname, l)}${typeof window === "undefined" ? "" : window.location.search}`;

  return (
    <div className={`lang-switch lang-${variant}`} onKeyDown={open ? onKey : undefined}>
      <button
        ref={button}
        type="button"
        className="lang-trigger"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${visible}. ${t("label", { current: localeNames[locale] })}`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Globe size={variant === "nav" ? 18 : 17} strokeWidth={1.6} aria-hidden="true" />
        {variant === "nav" ? (
          <span aria-hidden="true">{visible}</span>
        ) : (
<span aria-hidden="true">{visible}</span>
        )}
        <ChevronDown size={14} className="chev" aria-hidden="true" />
      </button>
      {open && (
        <ul ref={list} id={id} className="lang-menu" aria-label={t("title")}>
          {locales.map((l) => (
            <li key={l}>
              <a
                href={href(l)}
                lang={l}
                hrefLang={l}
                dir={isRtl(l) ? "rtl" : "ltr"}
                aria-current={l === locale ? "true" : undefined}
                onClick={() => rememberLocale(l)}
              >
                <span>{localeNames[l]}</span>
                {l === locale && <Check size={16} aria-hidden="true" />}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
