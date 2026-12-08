import { intlLocale, type Locale } from "@/i18n/locales";
import type { Product } from "@/types/catalog";
export const calculateProductSubtotal = (product: Product, quantity = 1) =>
  product.proposed_price_eur * quantity;
/** `locale`: código corto de la web (es, en, ar…) o etiqueta BCP 47. Árabe con cifras latinas. */
export const formatEuroPrice = (amount: number, locale = "es") =>
  new Intl.NumberFormat(intlLocale[locale as Locale] ?? locale, { style: "currency", currency: "EUR" }).format(amount);
