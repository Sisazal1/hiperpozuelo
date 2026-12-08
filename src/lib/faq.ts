import { useLocale, useTranslations } from "next-intl";
import { commerceConfig, ordersEnabled, paymentRules } from "@/config/commerce";
import { subscriptionConfig } from "@/config/subscription";
import { pointsConfig } from "@/config/points";
import { siteConfig } from "@/config/site";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import { intlLocale, type Locale } from "@/i18n/locales";

// Fuente única de preguntas frecuentes (home, ficha y /faq). Solo datos confirmados en config; los textos
// viven en messages/<idioma>.json (faq.items) y las cifras salen de config, formateadas por idioma.
export function useFaq() {
  const t = useTranslations("faq.items");
  const locale = useLocale();
  const eur = (n: number) => formatEuroPrice(n, locale);
  const weeks = new Intl.ListFormat(intlLocale[locale as Locale] ?? locale, { type: "disjunction" }).format(subscriptionConfig.weeks.map(String));
  const item = (k: string, values: Record<string, string | number> = {}, home = false) => ({
    q: t(`${k}.q` as "free.q"),
    a: t(`${k}.a` as "free.a", values),
    home,
  });
  return [
    item("free", { free: eur(commerceConfig.freeShippingThreshold), fee: eur(commerceConfig.standardShippingFee) }, true),
    item("pickup", {}, true),
    item("zones"),
    ...(ordersEnabled
      ? [paymentRules.codSurcharge > 0 ? item("cod", { max: eur(paymentRules.codMax), fee: eur(paymentRules.codSurcharge) }) : item("codNoFee", { max: eur(paymentRules.codMax) })]
      : []),
    item("packs", {}, true),
    item(ordersEnabled ? "payOrders" : "pay", {}, true),
    item("returns", {}, true),
    ...(siteConfig.deliveryTime ? [{ q: t("when.q"), a: siteConfig.deliveryTime, home: false }] : ordersEnabled ? [item("when")] : []),
    ...(ordersEnabled
      ? [
          item("subscription", { weeks, rate: subscriptionConfig.discountRate * 100, min: eur(subscriptionConfig.minAfterDiscount) }),
          item("points", { per: pointsConfig.perEuro, points: pointsConfig.reward.points, euros: eur(pointsConfig.reward.euros), min: eur(pointsConfig.minSubtotal) }),
        ]
      : []),
    item(ordersEnabled ? "accountOrders" : "account"),
  ];
}
