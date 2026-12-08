"use client";
import PointsNote from "@/components/points/PointsNote";
import Reviews, { RatingLink } from "@/components/reviews/Reviews";
import type { ReviewData } from "@/config/reviews";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { useRouter } from "@/i18n/routing";
import { useMemo, useRef, useState } from "react";
import { Check, Plus, RefreshCw, RotateCcw, ShoppingBag } from "lucide-react";
import { pricedItems, subscriptionConfig, subscriptionQuote } from "@/config/subscription";
import PdpChoice, { MIN_ID, type Mode } from "@/components/subscription/PdpChoice";
import { saveDraft } from "@/lib/subscription-draft";
import { getAllBundles } from "@/lib/catalog/bundles";
import { useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice, useTierLabel } from "@/i18n/format";
import { getProductById, photoFor } from "@/lib/catalog/products";
import { families } from "@/lib/catalog/families";
import { lineUnitPrice } from "@/lib/cart/totals";
import { useStore } from "@/state/store";
import type { Bundle, BundleTier, Product } from "@/types/catalog";
import ProductVisual from "@/components/catalog/ProductVisual";
import Gallery from "@/components/pdp/Gallery";
import { Accordion, BuyBar, CompletePacks, FactsBand, FamilyTiles, PayRow, PdpFaq, ReturnsAccordion, ShippingBox, Stepper, stickyColumn, useAvailability } from "@/components/pdp/parts";
import { useBuyBar } from "@/components/pdp/useBuyBar";
import { useAddedFeedback, useTweenedNumber } from "@/components/motion/hooks";
import Unboxing from "@/components/motion/unboxing/Unboxing";

// Piezas grandes: en la caja van en la base, no en una bandeja.
const BIG = new Set(["HP-BTH-007", "HP-BTH-008", "HP-CLE-005", "HP-CLE-007", "HP-CLE-008", "HP-ORG-002", "HP-ORG-007"]);

const tiers: BundleTier[] = ["small", "medium", "large"];

export default function PackDetail({ familyId, bundle, reviews }: { familyId: string; bundle: Bundle; reviews: ReviewData }) {
  const { addBundle, addCustomBundle } = useStore();
  const t = useTranslations("pack");
  const tp = useTranslations("pdp");
  const ct = useCatalogT();
  const tierLabel = useTierLabel();
  const formatEuroPrice = usePrice();
  const family = families.find((f) => f.id === familyId)!;
  const siblings = getAllBundles().filter((b) => b.category_id === familyId);
  const products = useMemo(() => bundle.product_ids.map(getProductById).filter(Boolean) as Product[], [bundle]);
  const { soldOut, subscriptions } = useAvailability();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("once");
  const [weeks, setWeeks] = useState<number>(subscriptionConfig.defaultWeeks);
  const [edits, setEdits] = useState<Record<string, number>>({});
  const qty = (id: string) => (soldOut.includes(id) ? 0 : (edits[id] ?? 1));
  const chosen = products.filter((p) => qty(p.id) > 0);
  const untouched = products.every((p) => qty(p.id) === 1);
  const quantities = Object.fromEntries(chosen.map((p) => [p.id, qty(p.id)]));
  const total = untouched
    ? (lineUnitPrice({ type: "bundle", bundleId: bundle.id }) ?? 0)
    : (lineUnitPrice({ type: "custom_bundle", productIds: chosen.map((p) => p.id), quantities }) ?? 0);
  const subItems = chosen.map((p) => ({ id: p.id, n: qty(p.id) }));
  const quote = subscriptionQuote(pricedItems(subItems), "collect");
  const subs = subscriptions && mode === "subs";
  const shown = subs ? quote.goods / 100 : total;
  const price = useTweenedNumber(shown);
  const every = tp("every", { weeks });
  const count = chosen.reduce((n, p) => n + qty(p.id), 0);
  const [added, flash] = useAddedFeedback(1800);
  const panel = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLButtonElement>(null);
  const showBar = useBuyBar(panel, cta);

  const add = () => {
    if (subs) {
      // La suscripción no entra en la cesta: va a su propio checkout con el desglose y el consentimiento.
      if (quote.missing) return;
      saveDraft({ items: subItems, weeks });
      router.push("/reposicion/suscripcion");
      return;
    }
    if (untouched) addBundle(bundle.id, bundle.tier);
    else addCustomBundle(chosen.map((p) => p.id), quantities, familyId);
    flash();
  };
  const reason = count === 0 ? t("pickOne") : "";
  const short = subs && quote.missing > 0; // falta para el mínimo: botón desactivado, motivo en el aviso de arriba
  const barNote = subs ? (short ? `${every} · ${tp("missing", { amount: formatEuroPrice(quote.missing / 100) })}` : every) : undefined;
  const name = ct.bundle(bundle);
  const famLabel = ct.fam(family);

  return (
    <div className="product-page">
      <nav className="breadcrumbs" aria-label={tp("breadcrumbs")}>
        <ol>
          <li>
            <Link href="/packs">{t("packs")}</Link>
          </li>
          <li aria-current="page">{name}</li>
        </ol>
      </nav>
      <div className="pdp">
        <div className="pdp-col" ref={stickyColumn}>
          <Gallery
            images={[bundle.image, photoFor(`pack-${bundle.id}-plano`), family.image].filter((s): s is string => !!s)}
            alt={t("altOpen", { name })}
            alts={[t("altOpen", { name }), t("altFlat", { count: products.length }), t("altClosed", { family: famLabel })]}
            tile={null}
          />
        </div>
        <div className="pdp-col pdp-panel" ref={panel}>
          <div className="pdp-inner" ref={stickyColumn}>
            <RatingLink data={reviews} />
            <div className="pdp-head">
              <div>
                <h1>{name}</h1>
                <p className="pdp-sub">{ct.fam(family, "tagline")}</p>
              </div>
            </div>
            <ul className="pdp-chips">
              <li className="is-price pack-summary-price" aria-live="polite">
                {formatEuroPrice(total)}
              </li>
              <li>{tp("items", { count })}</li>
            </ul>
            <p className="pdp-desc">
              {ct.bundleDesc(bundle)} {t("priceIsSum")} <a href="#detalles">{tp("seeDetails")}</a>
            </p>
            <div className="pack-segmented" role="radiogroup" aria-label={t("size")} style={{ ["--tier-index" as string]: tiers.indexOf(bundle.tier) }}>
              <span className="pack-segmented-pill" aria-hidden="true" />
              {tiers.map((tier) => {
                const b = siblings.find((x) => x.tier === tier);
                return (
                  <Link key={tier} href={`/packs/${familyId}/${tier}`} scroll={false} replace role="radio" aria-checked={bundle.tier === tier} className={bundle.tier === tier ? "selected" : ""}>
                    {tierLabel(tier)}
                    <small>{tp("items", { count: b?.product_ids.length ?? 0 })}</small>
                  </Link>
                );
              })}
            </div>
            <div className="pdp-contents-head">
              <h2>{t("choose")}</h2>
              {Object.keys(edits).length > 0 && (
                <button type="button" onClick={() => setEdits({})}>
                  <RotateCcw size={16} aria-hidden="true" /> {t("original")}
                </button>
              )}
            </div>
            <ul className="pdp-contents">
              {products.map((p) => {
                const out = soldOut.includes(p.id);
                const n = qty(p.id);
                return (
                  <li key={p.id} data-off={n === 0 || undefined}>
                    <ProductVisual categoryId={p.category_id} subcategory={p.subcategory} image={p.image} size="sm" />
                    <span>
                      <Link href={`/product/${p.slug}`}>{ct.name(p)}</Link>
                      <small>{formatEuroPrice(p.proposed_price_eur)}</small>
                    </span>
                    {out ? (
                      <em>{tp("soldOut")}</em>
                    ) : n === 0 ? (
                      <button type="button" className="pdp-plus" aria-label={tp("addNamed", { name: ct.name(p) })} onClick={() => setEdits({ ...edits, [p.id]: 1 })}>
                        <Plus size={18} />
                      </button>
                    ) : (
                      <Stepper value={n} min={0} label={ct.name(p)} onChange={(v) => setEdits({ ...edits, [p.id]: v })} />
                    )}
                  </li>
                );
              })}
            </ul>
            {subscriptions && count > 0 && <PdpChoice mode={mode} onMode={setMode} once={Math.round(total * 100)} quote={quote} weeks={weeks} onWeeks={setWeeks} />}
            <button ref={cta} type="button" className={`btn btn-primary btn-lg btn-block add-main ${added ? "is-added" : ""}`} onClick={add} disabled={!!reason || short} aria-describedby={short ? MIN_ID : undefined}>
              {reason || (
                <>
                  <span className="add-main-label">
                    {subs ? <RefreshCw size={18} /> : added ? <Check size={18} /> : <ShoppingBag size={18} />}
                    {subs ? tp("subscribe") : added ? tp("added") : untouched ? t("addPack") : t("addMine")}
                  </span>
                  <span className="add-main-price">
                    {formatEuroPrice(price)}
                    {subs && <small> {every}</small>}
                  </span>
                </>
              )}
            </button>
            <PayRow total={shown} recurring={subs} />
            {!subs && <ShippingBox />}
            {!subs && <PointsNote goodsCents={Math.round(total * 100)} />}
            <div className="pdp-acc">
              <Accordion title={tp("included")} id="detalles" open>
                {chosen.length ? (
                  <ul>
                    {chosen.map((p) => (
                      <li key={p.id}>
                        {qty(p.id)} × {ct.name(p)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{t("noneYet")}</p>
                )}
              </Accordion>
              <ReturnsAccordion />
            </div>
          </div>
        </div>
      </div>
      <Unboxing
        items={products.map((p) => ({ id: p.id, name: ct.name(p), price: formatEuroPrice(p.proposed_price_eur), img: `/products/cutout/${p.slug}.webp`, big: BIG.has(p.id) }))}
        floors={tiers.indexOf(bundle.tier) + 1}
        word={family.label.toUpperCase()}
        title={t("unboxTitle")}
        total={formatEuroPrice(lineUnitPrice({ type: "bundle", bundleId: bundle.id }) ?? 0)}
        tagline={ct.fam(family, "tagline")}
        photo={photoFor(`pack-${bundle.id}-caja`) ? `/products/caja/pack-${bundle.id}-1600.webp` : null}
        onAdd={() => {
          addBundle(bundle.id, bundle.tier);
          flash();
        }}
      />
      <CompletePacks familyId={familyId} soldOut={soldOut} />
      <Reviews type="bundle" id={bundle.id} data={reviews} />
      <FamilyTiles />
      <FactsBand />
      <PdpFaq />
      <BuyBar show={showBar} visual={<Image className="pdp-bar-img" src={bundle.image ?? family.image} alt="" width={48} height={48} />} name={name} price={shown} note={barNote}>
        <button className={`btn btn-primary ${added ? "is-added" : ""}`} onClick={add} disabled={!!reason || short}>
          {subs ? <RefreshCw size={17} /> : added ? <Check size={17} /> : <ShoppingBag size={17} />} {subs ? tp("subscribe") : added ? tp("added") : tp("add")}
        </button>
      </BuyBar>
    </div>
  );
}
