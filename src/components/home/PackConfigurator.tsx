"use client";
import { Link } from "@/i18n/routing";
import { useState } from "react";
import { ArrowRight, Check, ShoppingBag } from "lucide-react";
import { getAllBundles, calculateBundleTotal } from "@/lib/catalog/bundles";
import { useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice, useTierLabel } from "@/i18n/format";
import { families } from "@/lib/catalog/families";
import { getProductById } from "@/lib/catalog/products";
import { useStore } from "@/state/store";
import type { BundleTier } from "@/types/catalog";
import ProductVisual from "@/components/catalog/ProductVisual";
import { useAddedFeedback, useTweenedNumber } from "@/components/motion/hooks";

const tiers: BundleTier[] = ["small", "medium", "large"];
const bundles = getAllBundles();

/** Configurador estilo Huel: estancia + tamaño → contenido y precio en vivo, sin salir de la home. */
export default function PackConfigurator() {
  const t = useTranslations("config");
  const ct = useCatalogT();
  const tierLabel = useTierLabel();
  const formatEuroPrice = usePrice();
  const { addBundle } = useStore();
  const [family, setFamily] = useState<string>(families[0].id);
  const [tier, setTier] = useState<BundleTier>("medium");
  const [added, flash] = useAddedFeedback();
  const bundle = bundles.find((b) => b.category_id === family && b.tier === tier)!;
  const price = useTweenedNumber(calculateBundleTotal(bundle));
  const famIndex = families.findIndex((f) => f.id === family);
  return (
    <div className="configurator" data-reveal>
      <div className="configurator-controls">
        <div className="seg seg-wide" role="radiogroup" aria-label={t("room")} style={{ ["--n" as string]: families.length, ["--idx" as string]: famIndex }}>
          <span className="seg-pill" aria-hidden="true" />
          {families.map((f) => (
            <button key={f.id} role="radio" aria-checked={family === f.id} className={family === f.id ? "selected" : ""} onClick={() => setFamily(f.id)}>
              {ct.fam(f)}
            </button>
          ))}
        </div>
        <div className="seg" role="radiogroup" aria-label={t("size")} style={{ ["--n" as string]: 3, ["--idx" as string]: tiers.indexOf(tier) }}>
          <span className="seg-pill" aria-hidden="true" />
          {tiers.map((t) => (
            <button key={t} role="radio" aria-checked={tier === t} className={tier === t ? "selected" : ""} onClick={() => setTier(t)}>
              {tierLabel(t)}
            </button>
          ))}
        </div>
      </div>
      <div className="configurator-body">
        <ul className="configurator-items" key={bundle.id} aria-label={t("contents", { name: ct.bundle(bundle) })}>
          {bundle.product_ids.map((id, i) => {
            const p = getProductById(id);
            return p ? (
              <li key={id} style={{ ["--i" as string]: i }}>
                <ProductVisual categoryId={p.category_id} subcategory={p.subcategory} image={p.image} size="sm" />
                <span>{ct.name(p)}</span>
              </li>
            ) : null;
          })}
        </ul>
        <div className="configurator-summary">
          <span className="eyebrow">{ct.bundle(bundle)}</span>
          <strong className="configurator-price">{formatEuroPrice(price)}</strong>
          <span className="configurator-meta">{t("items", { count: bundle.product_ids.length })}</span>
          <button
            className={`btn btn-primary btn-lg btn-block ${added ? "is-added" : ""}`}
            onClick={() => {
              addBundle(bundle.id, bundle.tier);
              flash();
            }}
          >
            {added ? <Check size={18} /> : <ShoppingBag size={18} />} {added ? t("added") : t("add")}
          </button>
          <Link className="text-link" href={`/packs/${family}/${tier}`}>
            {t("detail")} <ArrowRight size={15} className="flip-rtl" />
          </Link>
        </div>
      </div>
    </div>
  );
}
