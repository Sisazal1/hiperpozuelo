import { useLocale, useTranslations } from "next-intl";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import { intlLocale, type Locale } from "@/i18n/locales";

/** Precio en euros con el formato del idioma activo. Árabe con cifras latinas (ver intlLocale). */
export function usePrice() {
  const locale = useLocale();
  return (amount: number) => formatEuroPrice(amount, locale);
}

/** Pequeño / Mediano / Grande en el idioma activo (glosario). */
export function useTierLabel() {
  const t = useTranslations("tier");
  return (tier: string) => (t.has(tier) ? t(tier as "small") : tier);
}

/** Importe en céntimos → precio del idioma activo. */
export function useCents() {
  const price = usePrice();
  return (c: number) => price(c / 100);
}

/** Fecha larga en el idioma activo, hora de Madrid. `withYear: false` → «7 de diciembre». */
export function formatDate(iso: string | Date, locale: string, withYear = true) {
  return new Date(iso).toLocaleDateString(intlLocale[locale as Locale] ?? locale, {
    timeZone: "Europe/Madrid",
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
  });
}
export function useDate() {
  const locale = useLocale();
  return (iso: string | Date, withYear = true) => formatDate(iso, locale, withYear);
}

/** Estado del pedido y del pago, en palabras del cliente y en su idioma (mensajes `order.*`). */
export function paymentKey(status: string, mode: string) {
  if (status === "pending") return mode === "cod" ? "payCod" : mode === "pickup" ? "payPickup" : "payIncomplete";
  if (status === "collected" || status === "verified") return "paid";
  return `pay_${status}`;
}
