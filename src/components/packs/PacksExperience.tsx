"use client";
import { Link } from "@/i18n/routing";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getAllBundles, calculateBundleTotal } from "@/lib/catalog/bundles";
import { useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice, useTierLabel } from "@/i18n/format";
import type { BundleTier } from "@/types/catalog";

import { families } from "@/lib/catalog/families";
const tiers: BundleTier[] = ["small", "medium", "large"];

export default function PacksOverview() {
  const bundles = getAllBundles();
  const t = useTranslations("packs");
  const ct = useCatalogT();
  const tierLabel = useTierLabel();
  const formatEuroPrice = usePrice();
  return (
    <div className="packs-page packs-overview-page">
      <header className="packs-overview-hero">
        <span className="eyebrow" data-reveal>
          {t("eyebrow")}
        </span>
        <h1 data-reveal>{t("title")}</h1>
        <p data-reveal>{t("lede")}</p>
      </header>
      <div className="packs-family-grid" data-reveal-stagger>
        {families.map((family, index) => {
          const familyBundles = bundles.filter((bundle) => bundle.category_id === family.id);
          const from = Math.min(...familyBundles.map(calculateBundleTotal));
          return (
            <article className="pack-family-card" id={family.id} key={family.id} data-reveal>
              <Link href={`/packs/${family.id}/medium`} className="pack-family-media" tabIndex={-1} aria-hidden="true">
                <Image src={family.image} alt="" fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 25vw" priority={index < 2} />
                <span className="pack-family-from">{t("from", { price: formatEuroPrice(from) })}</span>
              </Link>
              <div className="pack-family-copy">
                <h2>
                  <Link href={`/packs/${family.id}/medium`}>{t("familyPack", { family: ct.fam(family) })}</Link>
                </h2>
                <p>{ct.fam(family, "intro")}</p>
                <ul className="pack-size-list">
                  {tiers.map((tier) => {
                    const bundle = familyBundles.find((item) => item.tier === tier);
                    return bundle ? (
                      <li key={tier}>
                        <Link href={`/packs/${family.id}/${tier}`} className="pack-size-row">
                          <span>
                            {tierLabel(tier)}
                            <small>{t("items", { count: bundle.product_ids.length })}</small>
                          </span>
                          <strong className="price">{formatEuroPrice(calculateBundleTotal(bundle))}</strong>
                          <ArrowRight size={16} aria-hidden="true" className="flip-rtl" />
                        </Link>
                      </li>
                    ) : null;
                  })}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
      <section className="packs-custom-callout" data-reveal>
        <div>
          <span className="eyebrow">{t("customEyebrow")}</span>
          <h2>{t("customTitle")}</h2>
          <p>{t("customText")}</p>
        </div>
        <Link className="btn btn-primary" href="/build-pack">
          {t("customCta")} <ArrowRight size={17} className="flip-rtl" />
        </Link>
      </section>
    </div>
  );
}
