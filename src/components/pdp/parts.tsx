"use client";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ChevronDown, Check, Minus, Plus, ShoppingBag, Store, Truck } from "lucide-react";
import { commerceConfig, paymentRules } from "@/config/commerce";
import { useStore } from "@/state/store";
import { cartSummary } from "@/lib/cart/totals";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import { getAllBundles, calculateBundleTotal } from "@/lib/catalog/bundles";
import { getAllProducts } from "@/lib/catalog/products";
import { families } from "@/lib/catalog/families";
import { useFaq } from "@/lib/faq";
import { useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice } from "@/i18n/format";
import PaymentMarks, { methodNames, usePaymentMethods } from "@/components/orders/PaymentMarks";
import ProductVisual from "@/components/catalog/ProductVisual";
import { useAddedFeedback } from "@/components/motion/hooks";
import type { Bundle, Product } from "@/types/catalog";

/** Agotado = inventariado en 0. Si no hay inventario o falla la consulta, no se afirma nada. */
export function useAvailability() {
  const [state, setState] = useState<{ soldOut: string[]; subscriptions: boolean }>({ soldOut: [], subscriptions: false });
  useEffect(() => {
    let on = true;
    fetch("/api/availability")
      .then((r) => (r.ok ? r.json() : ({} as any)))
      .then((d) => on && setState({ soldOut: Array.isArray(d.soldOut) ? d.soldOut : [], subscriptions: d.subscriptions === true }))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  return state;
}
export const useSoldOut = () => useAvailability().soldOut;

/** La columna más corta se queda fija; si no cabe en pantalla, se ancla por abajo para no cortarse. */
export function stickyColumn(el: HTMLElement | null) {
  if (!el) return;
  const ro = new ResizeObserver(() => el.style.setProperty("--col-h", `${el.offsetHeight}px`));
  ro.observe(el);
  return () => ro.disconnect();
}

export function Stepper({ value, onChange, label, min = 1, disabled }: { value: number; onChange: (n: number) => void; label: string; min?: number; disabled?: boolean }) {
  const t = useTranslations("pdp");
  return (
    <div className="quantity-control" role="group" aria-label={t("qty", { name: label })}>
      <button type="button" aria-label={t("qtyDown", { name: label })} disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Minus size={16} />
      </button>
      <span className="qty-value" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label={t("qtyUp", { name: label })} disabled={disabled || value >= paymentRules.maxLineQuantity} onClick={() => onChange(Math.min(paymentRules.maxLineQuantity, value + 1))}>
        <Plus size={16} />
      </button>
    </div>
  );
}

/** Solo métodos activos; Klarna desde su mínimo. Con cobro periódico, solo tarjeta y sus wallets: ni Bizum ni Klarna. */
const RECURRING = ["visa", "mastercard", "amex", "apple_pay", "google_pay"];
export function PayRow({ total, recurring = false }: { total: number; recurring?: boolean }) {
  const m = usePaymentMethods();
  const keys = m ? methodNames(m).filter((k) => (recurring ? RECURRING.includes(k) : k !== "klarna" || total >= paymentRules.klarnaMin)) : [];
  return <div className="pdp-pay">{m && <PaymentMarks keys={keys} />}</div>;
}

export function ShippingBox() {
  const t = useTranslations("pdp");
  const formatEuroPrice = usePrice();
  const { cart, discountCode, hydrated } = useStore();
  const s = cartSummary(cart, discountCode);
  return (
    <div className="pdp-ship">
      <p>
        <Truck size={20} aria-hidden="true" />
        <span>
          {t.rich("shipFee", { fee: formatEuroPrice(commerceConfig.standardShippingFee), free: formatEuroPrice(commerceConfig.freeShippingThreshold), b: (c) => <strong>{c}</strong> })}
        </span>
      </p>
      <p>
        <Store size={20} aria-hidden="true" />
        <span>
          {t.rich("pickup", { b: (c) => <strong>{c}</strong> })}
        </span>
      </p>
      {hydrated && cart.length > 0 && (
        <div className="pdp-ship-progress" role="status">
          <span>
            {s.freeShippingReached ? t("cartFree") : t("cartMissing", { amount: formatEuroPrice(s.remainingForFreeShipping) })}
          </span>
          <i aria-hidden="true">
            <b style={{ transform: `scaleX(${s.freeShippingProgress / 100})` }} />
          </i>
        </div>
      )}
      <Link href="/envios-y-devoluciones">{t("zonesLink")}</Link>
    </div>
  );
}

export function Accordion({ title, children, open, id }: { title: string; children: React.ReactNode; open?: boolean; id?: string }) {
  return (
    <details className="faq-item" open={open} id={id}>
      <summary>
        {title}
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <div className="faq-answer">{children}</div>
    </details>
  );
}

export function ReturnsAccordion() {
  const t = useTranslations("pdp");
  const formatEuroPrice = usePrice();
  return (
    <Accordion title={t("returnsTitle")}>
      <p>{t("returnsShip", { fee: formatEuroPrice(commerceConfig.standardShippingFee), free: formatEuroPrice(commerceConfig.freeShippingThreshold) })}</p>
      <p>
        {t("returnsText")} <Link href="/envios-y-devoluciones">{t("returnsLink")}</Link>
      </p>
    </Accordion>
  );
}

/** Barra de compra fija: aparece cuando el panel (o el botón, en móvil) ya no se ve. */
/**
 * Barra de compra fija. Se pinta en <body> (portal): dentro de .page-transition, que lleva transform durante la
 * entrada de página, position: fixed se anclaba al final del documento y la barra «saltaba» al viewport (CLS 0,08).
 */
export function BuyBar({ show, visual, name, price, note, children }: { show: boolean; visual: React.ReactNode; name: string; price: number; note?: string; children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const formatEuroPrice = usePrice();
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div className={`sticky-buy ${show ? "is-visible" : ""}`} aria-hidden={!show} inert={!show}>
      <div className="sticky-buy-inner">
        {visual}
        <div className="sticky-buy-copy">
          <strong>{name}</strong>
          <span>
            {formatEuroPrice(price)}
            {note ? ` ${note}` : ""}
          </span>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function RailCard({ href, name, meta, price, visual, onAdd, soldOut }: { href: string; name: string; meta: string; price: number; visual: React.ReactNode; onAdd: () => void; soldOut?: boolean }) {
  const [added, flash] = useAddedFeedback();
  const t = useTranslations("pdp");
  const formatEuroPrice = usePrice();
  return (
    <li className="pdp-rail-card">
      <Link href={href} className="pdp-rail-media" tabIndex={-1} aria-hidden="true">
        {visual}
      </Link>
      <strong className="price">{formatEuroPrice(price)}</strong>
      <h3>
        <Link href={href}>{name}</Link>
      </h3>
      <p>{meta}</p>
      <button
        type="button"
        className={`btn btn-secondary btn-sm ${added ? "is-added" : ""}`}
        disabled={soldOut}
        aria-label={soldOut ? t("soldOutNamed", { name }) : t("addNamed", { name })}
        onClick={() => {
          onAdd();
          flash();
        }}
      >
        {added ? <Check size={16} /> : <ShoppingBag size={16} />} {soldOut ? t("soldOut") : added ? t("added") : t("add")}
      </button>
    </li>
  );
}

export function CompleteProducts({ products, soldOut }: { products: Product[]; soldOut: string[] }) {
  const { addProduct } = useStore();
  const t = useTranslations("pdp");
  const ct = useCatalogT();
  if (!products.length) return null;
  return (
    <section className="pdp-section" aria-labelledby="completa">
      <h2 id="completa">{t("complete")}</h2>
      <ul className="pdp-rail" data-n={Math.min(4, products.length)}>
        {products.slice(0, 4).map((p) => (
          <RailCard
            key={p.id}
            href={`/product/${p.slug}`}
            name={ct.name(p)}
            meta={ct.sub(p.subcategory)}
            price={p.proposed_price_eur}
            visual={<ProductVisual categoryId={p.category_id} subcategory={p.subcategory} image={p.image} />}
            onAdd={() => addProduct(p.id)}
            soldOut={soldOut.includes(p.id)}
          />
        ))}
      </ul>
    </section>
  );
}

export function CompletePacks({ familyId, soldOut }: { familyId: string; soldOut: string[] }) {
  const { addBundle } = useStore();
  const t = useTranslations("pdp");
  const ct = useCatalogT();
  const others = families.flatMap((f) => {
    const b = f.id !== familyId ? getAllBundles().find((x) => x.category_id === f.id && x.tier === "small") : undefined;
    return b ? [{ f, b }] : [];
  });
  return (
    <section className="pdp-section" aria-labelledby="completa">
      <h2 id="completa">{t("complete")}</h2>
      <ul className="pdp-rail" data-n={Math.min(4, others.length)}>
        {others.slice(0, 4).map(({ f, b }) => (
          <RailCard
            key={b.id}
            href={`/packs/${f.id}/small`}
            name={ct.bundle(b)}
            meta={t("items", { count: b.product_ids.length })}
            price={calculateBundleTotal(b)}
            visual={<Image src={f.image} alt="" fill sizes="(max-width: 700px) 60vw, 25vw" />}
            onAdd={() => addBundle(b.id, b.tier)}
            soldOut={b.product_ids.some((id) => soldOut.includes(id))}
          />
        ))}
      </ul>
    </section>
  );
}

export function FamilyTiles() {
  const t = useTranslations("pdp");
  const ct = useCatalogT();
  return (
    <section className="pdp-section" aria-labelledby="familias">
      <h2 id="familias">{t("otherRoom")}</h2>
      <ul className="pdp-families">
        {families.map((f) => (
          <li key={f.id}>
            <Link href={`/packs/${f.id}/medium`}>
              <Image src={f.image} alt="" fill sizes="(max-width: 700px) 50vw, 25vw" />
              <span>
                {t("familyPack", { family: ct.fam(f) })} <ArrowRight size={18} aria-hidden="true" className="flip-rtl" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FactsBand() {
  const t = useTranslations("pdp.facts");
  const formatEuroPrice = usePrice();
  const facts: [string, string][] = [
    [String(getAllProducts().length), t("items")],
    [String(getAllBundles().length), t("packs")],
    [formatEuroPrice(commerceConfig.freeShippingThreshold), t("free")],
    [formatEuroPrice(0), t("pickup")],
    [t("daysN"), t("days")],
  ];
  return (
    <section className="pdp-facts" aria-labelledby="datos">
      <div>
        <h2 id="datos">{t("title")}</h2>
        <dl>
          {facts.map(([n, t]) => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function PdpFaq() {
  const t = useTranslations("pdp");
  const faq = useFaq();
  return (
    <section className="pdp-section pdp-faq" aria-labelledby="dudas">
      <div>
        <h2 id="dudas">{t("faqTitle")}</h2>
        <Link className="text-link" href="/faq">
          {t("faqAll")} <ArrowRight size={16} aria-hidden="true" className="flip-rtl" />
        </Link>
      </div>
      <div className="hp-home-faq">
        {faq.filter((f) => f.home).map((f) => (
          <Accordion key={f.q} title={f.q}>
            <p>{f.a}</p>
          </Accordion>
        ))}
      </div>
    </section>
  );
}
