"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Heart, RefreshCw, ShoppingBag } from "lucide-react";
import { useStore } from "@/state/store";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import { getComplementaryProducts } from "@/lib/catalog/recommendations";
import { getCategoryById } from "@/lib/catalog/categories";
import { singular, unitsOf } from "@/lib/catalog/unit";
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
  const every = `cada ${weeks} semanas`;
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
  const ctaLabel = subs ? "Suscribirme" : added ? "Añadido a la cesta" : "Añadir a la cesta";
  const short = subs && quote.missing > 0; // motivo en el aviso de mínimo (aria-describedby) y en la barra fija
  const visual = (size: "sm" | "lg") => (
    <ProductVisual categoryId={product.category_id} subcategory={product.subcategory} image={product.image} name={product.name_es} size={size} priority={size === "lg"} />
  );
  return (
    <>
      <nav className="breadcrumbs" aria-label="Migas de pan">
        <ol>
          <li>
            <Link href="/shop">Tienda</Link>
          </li>
          {category && (
            <li>
              <Link href={`/category/${category.id}`}>{category.name_es}</Link>
            </li>
          )}
          <li aria-current="page">{product.name_es}</li>
        </ol>
      </nav>
      <div className="pdp">
        <div className="pdp-col" ref={stickyColumn}>
          <Gallery images={product.image ? [product.image] : []} alt={product.name_es} tile={visual("lg")} />
        </div>
        <div className="pdp-col pdp-panel" ref={panel}>
          <div className="pdp-inner" ref={stickyColumn}>
            <RatingLink data={reviews} />
            <div className="pdp-head">
              <div>
                <h1>{product.name_es}</h1>
                <p className="pdp-sub">{product.subcategory}</p>
              </div>
              <button
                className={`favorite-detail ${saved ? "is-saved" : ""}`}
                onClick={() => toggleFavorite(product.id)}
                aria-pressed={saved}
                aria-label={saved ? "Quitar de favoritos" : "Añadir a favoritos"}
              >
                <Heart size={20} fill={saved ? "currentColor" : "none"} />
              </button>
            </div>
            <ul className="pdp-chips">
              <li className="is-price">{formatEuroPrice(product.proposed_price_eur)}</li>
              {units && (
                <>
                  <li>
                    {units.count} {units.word}
                  </li>
                  <li>
                    {formatEuroPrice(product.proposed_price_eur / units.count)} por {singular(units.word)}
                  </li>
                </>
              )}
            </ul>
            <p className="pdp-desc">
              {product.description_es} <a href="#detalles">Ver detalles</a>
            </p>
            <div className="pdp-qty">
              <span>Cantidad</span>
              <Stepper value={quantity} onChange={setQuantity} label={product.name_es} disabled={out} />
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
                "Agotado"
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
              <Accordion title="Qué incluye" id="detalles" open>
                <p>
                  {product.name_es}. {product.description_es}
                </p>
                <p>Referencia {product.id}</p>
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
      <BuyBar show={showBar} visual={visual("sm")} name={product.name_es} price={total} note={subs ? (short ? `${every} · te faltan ${formatEuroPrice(quote.missing / 100)}` : every) : undefined}>
        <button className={`btn btn-primary ${added ? "is-added" : ""}`} onClick={add} disabled={out || short}>
          {subs ? <RefreshCw size={17} /> : added ? <Check size={17} /> : <ShoppingBag size={17} />} {out ? "Agotado" : subs ? "Suscribirme" : added ? "Añadido" : "Añadir"}
        </button>
      </BuyBar>
    </>
  );
}
