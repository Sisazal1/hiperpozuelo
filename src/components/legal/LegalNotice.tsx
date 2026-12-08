import { useLocale, useTranslations } from "next-intl";

/** Textos legales: solo en español (fase 2). En otro idioma, una línea arriba lo dice en el idioma del cliente. */
export default function LegalNotice() {
  const locale = useLocale();
  const t = useTranslations("legal");
  if (locale === "es") return null;
  return (
    <p className="legal-lang" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      {t("notice")}
    </p>
  );
}
