"use client";
import { Link } from "@/i18n/routing";
import { Plus } from "lucide-react";
import { discountedUnit, subscriptionConfig, type SubItem } from "@/config/subscription";
import { getProductById } from "@/lib/catalog/products";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import ProductVisual from "@/components/catalog/ProductVisual";
import { Stepper } from "@/components/pdp/parts";
import { useLocale, useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { useCents } from "@/i18n/format";

/** Solo para el servidor (correo, API): en la interfaz, useCents(). */
export const cents = (c: number) => formatEuroPrice(c / 100);

/** Los consumibles elegibles, con cantidades. */
export function RefillList({ qty, onChange, subs, soldOut = [], only }: { qty: Record<string, number>; onChange: (q: Record<string, number>) => void; subs: boolean; soldOut?: string[]; only?: string[] }) {
  const t = useTranslations("subs");
  const ct = useCatalogT();
  const cents = useCents();
  return (
    <ul className="pdp-contents refill-list">
      {(only ?? subscriptionConfig.eligible).map((id) => {
        const p = getProductById(id)!;
        const n = qty[id] ?? 0;
        const unit = Math.round(p.proposed_price_eur * 100);
        return (
          <li key={id} data-off={n === 0 || undefined}>
            <ProductVisual categoryId={p.category_id} subcategory={p.subcategory} image={p.image} size="sm" />
            <span>
              <Link href={`/product/${p.slug}`}>{ct.name(p)}</Link>
              <small>{subs ? t("withSubs", { price: cents(discountedUnit(unit)) }) : cents(unit)}</small>
            </span>
            {soldOut.includes(id) ? (
              <em>{t("soldOut")}</em>
            ) : n === 0 ? (
              <button type="button" className="pdp-plus" aria-label={t("addNamed", { name: ct.name(p) })} onClick={() => onChange({ ...qty, [id]: 1 })}>
                <Plus size={18} />
              </button>
            ) : (
              <Stepper value={n} min={0} label={ct.name(p)} onChange={(v) => onChange({ ...qty, [id]: Math.min(v, subscriptionConfig.maxQuantity) })} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export const toItems = (qty: Record<string, number>): SubItem[] => Object.entries(qty).map(([id, n]) => ({ id, n })).filter((i) => i.n > 0);
export const toQty = (items: SubItem[]) => Object.fromEntries(items.map((i) => [i.id, i.n]));

export function WeeksPicker({ value, onChange, name = "weeks", legend }: { legend?: string; value: number; onChange: (w: number) => void; name?: string }) {
  const t = useTranslations("subs");
  return (
    <fieldset className="refill-weeks">
      <legend>{legend ?? t("frequency")}</legend>
      <div>
        {subscriptionConfig.weeks.map((w) => (
          <label key={w}>
            <input type="radio" name={name} value={w} checked={value === w} onChange={() => onChange(w)} />
            <span>{t("weeksN", { weeks: w })}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export async function subscriptionPost(action: string, body: object): Promise<{ ok?: true; url?: string; error?: string; fields?: Record<string, string> }> {
  try {
    const r = await fetch(`/api/subscription/${action}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return await r.json();
  } catch {
    return { error: "offline" };
  }
}

/** Errores de la API de suscripción (llegan en español): offline y genérico traducidos; en ES, tal cual. */
export function useSubError() {
  const t = useTranslations("subs");
  const tc = useTranslations("checkout");
  const locale = useLocale();
  return {
    error: (e?: string) => (e === "offline" ? t("offline") : locale === "es" && e ? e : t("generic")),
    field: (k: string, e: string) => (k === "consent" ? t("consentErr") : tc.has(`fieldErrors.${k}`) ? tc(`fieldErrors.${k}` as "fieldErrors.name") : e),
  };
}
