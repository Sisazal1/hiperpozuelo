"use client";
import { Link } from "@/i18n/routing";
import { useRouter } from "@/i18n/routing";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Heart, RefreshCw, ShoppingBag } from "lucide-react";
import { useStore } from "@/state/store";
import { useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice } from "@/i18n/format";
import { getComplementaryProducts } from "@/lib/catalog/recommendations";
import { getCategoryById } from "@/lib/catalog/categories";
import { unitKey, unitsOf } from "@/lib/catalog/unit";
import type { Product } from "@/types/catalog";
import ProductVisual from "@/components/catalog/ProductVisual";
import Gallery from "@/components/pdp/Gallery";
import { Accordion, BuyBar, CompleteProducts, FactsBand, FamilyTiles, PayRow, PdpFaq, ReturnsAccordion, ShippingBox, Stepper, stickyColumn, useAvailability } from "@/components/pdp/parts";
import PointsNote from "@/components/points/PointsNote";
import Reviews, { RatingLink } from "@/components/reviews/Reviews";
import type { ReviewData } from "@/config/reviews";
import { pricedItems, subscriptionConfig, subscriptionQuote } from "@/config/subscription";
import PdpChoice, { MIN_ID, type Mode } from "@/components/subscription/PdpChoice";
import { toItems } from "@/components/subscription/parts";
import { saveDraft } from "@/lib/subscription-draft";
import { useBuyBar } from "@/components/pdp/useBuyBar";
import { track } from "@/lib/track";
import { useAddedFeedback, useTweenedNumber } from "@/components/motion/hooks";

export default function ProductExperience({ product, reviews }: { product: Product; reviews: ReviewData }) {
  useEffect(() => track("product_view"), [product.id]);
  const t = useTranslations("pdp");
  const ct = useCatalogT();
  const formatEuroPrice = usePrice();
  const name = ct.name(product);
  const { favorites, toggleFavorite, addProduct } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [added, flash] = useAddedFeedback();
  const panel = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLButtonElement>(null);
  const showBar = useBuyBar(panel, cta);
  const { soldOut, subscriptions } = useAvailability();
  const out = soldOut.includes(product.id);
  const router = useRouter();
  // En la ficha de producto, solo los consumibles de reposición; los packs tienen su propio selector.
  const canSubscribe = subscriptions && (subscriptionConfig.eligible as readonly string[]).includes(product.id) && !out;
  const [mode, setMode] = useState<Mode>("once");
  const [weeks, setWeeks] = useState<number>(subscriptionConfig.defaultWeeks);
  const [extra, setExtra] = useState<Record<string, number>>({});
  const subs = canSubscribe && mode === "subs";
  const subItems = [{ id: product.id, n: quantity }, ...toItems(extra).filter((i) => i.id !== product.id && !soldOut.includes(i.id))];
  const quote = subscriptionQuote(pricedItems(subItems), "collect");
  const once = product.proposed_price_eur * quantity;
  const total = subs ? quote.goods / 100 : once;
  const price = useTweenedNumber(total);
  const every = t("every", { weeks });
  const category = getCategoryById(product.category_id);
  const units = unitsOf(product);
  const related = useMemo(
    () => getComplementaryProducts(product.id).filter((item): item is NonNullable<typeof item> => Boolean(item)) as Product[],
    [product.id],
  );
  const saved = favorites.includes(product.id);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("hp-recent-products") || "[]");
      const list = Array.isArray(raw) ? raw : [];
      localStorage.setItem("hp-recent-products", JSON.stringify([product.id, ...list.filter((id: string) => id !== product.id)].slice(0, 4)));
    } catch {}
  }, [product.id]);
  const add = () => {
    if (subs) {
      // La suscripción no entra en la cesta: va a su propio checkout con el desglose y el consentimiento.
      if (quote.missing) return;
      saveDraft({ items: subItems, weeks });
      router.push("/reposicion/suscripcion");
      return;
    }
    for (let i = 0; i < quantity; i += 1) addProduct(product.id);
    flash();
  };
  const ctaLabel = subs ? t("subscribe") : added ? t("addedToCart") : t("addToCart");
  const short = subs && quote.missing > 0; // motivo en el aviso de mínimo (aria-describedby) y en la barra fija
  const visual = (size: "sm" | "lg") => (
    <ProductVisual categoryId={product.category_id} subcategory={product.subcategory} image={product.image} name={name} size={size} priority={size === "lg"} />
  );
  return (
    <>
      <nav className="breadcrumbs" aria-label={t("breadcrumbs")}>
        <ol>
          <li>
            <Link href="/shop">{t("shop")}</Link>
          </li>
          {category && (
            <li>
              <Link href={`/category/${category.id}`}>{ct.cat(category)}</Link>
            </li>
          )}
          <li aria-current="page">{name}</li>
        </ol>
      </nav>
      <div className="pdp">
        <div className="pdp-col" ref={stickyColumn}>
          <Gallery images={product.image ? [product.image] : []} alt={name} tile={visual("lg")} />
        </div>
        <div className="pdp-col pdp-panel" ref={panel}>
          <div className="pdp-inner" ref={stickyColumn}>
            <RatingLink data={reviews} />
            <div className="pdp-head">
              <div>
                <h1>{name}</h1>
                <p className="pdp-sub">{ct.sub(product.subcategory)}</p>
              </div>
              <button
                className={`favorite-detail ${saved ? "is-saved" : ""}`}
                onClick={() => toggleFavorite(product.id)}
                aria-pressed={saved}
                aria-label={saved ? t("unfavorite") : t("favorite")}
              >
                <Heart size={20} fill={saved ? "currentColor" : "none"} />
              </button>
            </div>
            <ul className="pdp-chips">
              <li className="is-price">{formatEuroPrice(product.proposed_price_eur)}</li>
              {units && (
                <>
                  <li>{t(`units.${unitKey(units.word)}`, { count: units.count })}</li>
                  <li>{t(`per.${unitKey(units.word)}`, { price: formatEuroPrice(product.proposed_price_eur / units.count) })}</li>
                </>
              )}
            </ul>
            <p className="pdp-desc">
              {ct.desc(product)} <a href="#detalles">{t("seeDetails")}</a>
            </p>
            <div className="pdp-qty">
              <span>{t("quantity")}</span>
              <Stepper value={quantity} onChange={setQuantity} label={name} disabled={out} />
            </div>
            {canSubscribe && (
              <PdpChoice
                mode={mode}
                onMode={setMode}
                once={Math.round(once * 100)}
                quote={quote}
                weeks={weeks}
                onWeeks={setWeeks}
                productId={product.id}
                extra={extra}
                onExtra={setExtra}
              />
            )}
            <button
              ref={cta}
              type="button"
              className={`btn btn-primary btn-lg btn-block add-main ${added ? "is-added" : ""}`}
              onClick={add}
              disabled={out || short}
              aria-describedby={short ? MIN_ID : undefined}
            >
              {out ? (
                t("soldOut")
              ) : (
                <>
                  <span className="add-main-label">
                    {subs ? <RefreshCw size={18} /> : added ? <Check size={18} /> : <ShoppingBag size={18} />}
                    {ctaLabel}
                  </span>
                  <span className="add-main-price">
                    {formatEuroPrice(price)}
                    {subs && <small> {every}</small>}
                  </span>
                </>
              )}
            </button>
            <PayRow total={total} recurring={subs} />
            {!subs && <ShippingBox />}
            {!subs && <PointsNote goodsCents={Math.round(total * 100)} />}
            <div className="pdp-acc">
              <Accordion title={t("included")} id="detalles" open>
                <p>
                  {name}. {ct.desc(product)}
                </p>
                <p>{t("reference", { id: product.id })}</p>
              </Accordion>
              <ReturnsAccordion />
            </div>
          </div>
        </div>
      </div>
      <CompleteProducts products={related} soldOut={soldOut} />
      <Reviews type="product" id={product.id} data={reviews} />
      <FamilyTiles />
      <FactsBand />
      <PdpFaq />
      <BuyBar show={showBar} visual={visual("sm")} name={name} price={total} note={subs ? (short ? `${every} · ${t("missing", { amount: formatEuroPrice(quote.missing / 100) })}` : every) : undefined}>
        <button className={`btn btn-primary ${added ? "is-added" : ""}`} onClick={add} disabled={out || short}>
          {subs ? <RefreshCw size={17} /> : added ? <Check size={17} /> : <ShoppingBag size={17} />} {out ? t("soldOut") : subs ? t("subscribe") : added ? t("added") : t("add")}
        </button>
      </BuyBar>
    </>
  );
}
