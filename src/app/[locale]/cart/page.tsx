"use client";
import { Link } from "@/i18n/routing";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Lock, Minus, Plus, ShoppingBag, Store, Trash2, Truck } from "lucide-react";
import PointsNote from "@/components/points/PointsNote";
import { useStore, type CartLine } from "@/state/store";
import { getProductById } from "@/lib/catalog/products";
import { getBundleById } from "@/lib/catalog/bundles";
import { useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice, useTierLabel } from "@/i18n/format";
import { commerceConfig } from "@/config/commerce";
import { cartSummary, lineTotal, lineUnitPrice } from "@/lib/cart/totals";
import ProductVisual from "@/components/catalog/ProductVisual";
import { useTweenedNumber } from "@/components/motion/hooks";

export default function CartPage() {
  const { cart, cartCount, updateQuantity, removeLine, discountCode, applyDiscountCode, removeDiscountCode, hydrated } = useStore();
  const t = useTranslations("cart");
  const formatEuroPrice = usePrice();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const s = cartSummary(cart, discountCode);
  const total = useTweenedNumber(s.finalTotal);

  const apply = () => {
    const value = code.trim().toUpperCase();
    if (value !== commerceConfig.welcomeDiscountCode) {
      setCodeError(t("codeInvalid"));
      return;
    }
    applyDiscountCode(value);
    setCode("");
    setCodeError("");
  };

  return (
    <div className="commerce-page">
      <div className="commerce-container">
        <Link href="/shop" className="back-link">
          <ArrowLeft size={17} className="flip-rtl" /> {t("continue")}
        </Link>
        <div className="commerce-heading" data-reveal>
          <div>
            <span className="eyebrow">{t("eyebrow")}</span>
            <h1>{t("title")}</h1>
          </div>
          {cart.length > 0 && <span className="dev-pill">{t("items", { count: cartCount })}</span>}
        </div>
        {!hydrated ? (
          <div className="skeleton-block" style={{ height: 240 }} aria-hidden="true" />
        ) : cart.length ? (
          <div className="commerce-grid">
            <ul className="cart-list" data-reveal-stagger>
              {cart.map((line) => (
                <CartLineView key={line.lineId} line={line} onChange={updateQuantity} onRemove={removeLine} />
              ))}
            </ul>
            <aside className="order-summary" aria-label={t("summaryLabel")}>
              <span className="eyebrow">{t("summary")}</span>
              <div className={`ship-meter ${s.freeShippingReached ? "is-complete" : ""}`}>
                <span className="ship-meter-label">
                  {s.freeShippingReached ? <Check size={16} /> : <Truck size={16} />}
                  {s.freeShippingReached ? (
                    t("freeReached")
                  ) : (
                    t.rich("freeMissing", { amount: formatEuroPrice(s.remainingForFreeShipping), b: (c) => <strong>{c}</strong> })
                  )}
                </span>
                <span className="ship-meter-track">
                  <span style={{ transform: `scaleX(${s.freeShippingProgress / 100})` }} />
                </span>
              </div>
              <div className="summary-line">
                <span>{t("subtotal")}</span>
                <strong>{formatEuroPrice(s.subtotal)}</strong>
              </div>
              {s.discount > 0 && (
                <div className="summary-line summary-discount">
                  <span>{t("discount", { code: discountCode ?? "" })}</span>
                  <strong>−{formatEuroPrice(s.discount)}</strong>
                </div>
              )}
              <div className="summary-line">
                <span>{t("homeDelivery")}</span>
                <strong>{s.shippingCost ? formatEuroPrice(s.shippingCost) : t("free")}</strong>
              </div>
              <p className="summary-note">
                <Store size={14} aria-hidden="true" /> {t("pickupNote")}
              </p>
              <div className="cart-coupon">
                {s.discount > 0 ? (
                  <button type="button" onClick={removeDiscountCode} className="cart-coupon-remove">
                    {t("removeCode", { code: discountCode ?? "" })}
                  </button>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      apply();
                    }}
                  >
                    <label htmlFor="coupon">{t("codeLabel")}</label>
                    <div className="cart-coupon-row">
                      <input
                        id="coupon"
                        value={code}
                        onChange={(event) => {
                          setCode(event.target.value);
                          setCodeError("");
                        }}
                        autoComplete="off"
                        aria-invalid={Boolean(codeError)}
                        aria-describedby={codeError ? "coupon-error" : undefined}
                      />
                      <button type="submit" disabled={!code.trim()}>
                        {t("apply")}
                      </button>
                    </div>
                    {codeError && (
                      <p id="coupon-error" className="field-error" role="alert">
                        {codeError}
                      </p>
                    )}
                  </form>
                )}
              </div>
              <div className="summary-total">
                <span>{t("total")}</span>
                <strong>{formatEuroPrice(total)}</strong>
              </div>
              <PointsNote goodsCents={Math.round(s.discountedSubtotal * 100)} />
              <Link className="btn btn-primary btn-block btn-lg" href="/checkout">
                {t("checkout")} <ArrowRight size={18} className="flip-rtl" />
              </Link>
              <p className="summary-secure">
                <Lock size={13} aria-hidden="true" /> {t("secure")}
              </p>
            </aside>
          </div>
        ) : (
          <div className="empty-commerce" data-reveal>
            <span className="empty-bag" aria-hidden="true">
              <ShoppingBag size={34} strokeWidth={1.4} />
            </span>
            <h2>{t("emptyTitle")}</h2>
            <p>{t("emptyText")}</p>
            <div className="empty-actions">
              <Link className="btn btn-primary" href="/packs">
                {t("seePacks")}
              </Link>
              <Link className="btn btn-secondary" href="/shop">
                {t("exploreShop")}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CartLineView({
  line,
  onChange,
  onRemove,
}: {
  line: CartLine;
  onChange: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const t = useTranslations("cart");
  const ct = useCatalogT();
  const tier = useTierLabel();
  const formatEuroPrice = usePrice();
  const product = line.type === "product" ? getProductById(line.productId) : undefined;
  const bundle = line.type === "bundle" ? getBundleById(line.bundleId) : undefined;
  const name = product ? ct.name(product) : bundle ? ct.bundle(bundle) : line.type === "custom_bundle" ? t("customPack") : t("lineUnavailable");
  const unit = lineUnitPrice(line) ?? 0;
  const total = useTweenedNumber(lineTotal(line));
  const included = (line.type === "bundle" ? bundle?.product_ids : line.type === "custom_bundle" ? line.productIds : []) || [];
  const categoryId = product?.category_id ?? bundle?.category_id ?? (line.type === "custom_bundle" ? line.categoryId : undefined) ?? "kitchen";
  return (
    <li className={`cart-item ${leaving ? "is-removing" : ""}`} data-reveal>
      <ProductVisual categoryId={categoryId} subcategory={product?.subcategory} image={product?.image ?? bundle?.image} name={name} size="md" className="cart-thumb" />
      <div className="cart-item-main">
        <span className="product-category">
          {line.type === "bundle"
            ? `${t("pack")} · ${tier(line.tier)}`
            : line.type === "custom_bundle"
              ? t("customPack")
              : product && ct.sub(product.subcategory)}
        </span>
        <h2>{product ? <Link href={`/product/${product.slug}`}>{name}</Link> : name}</h2>
        {line.type !== "product" && (
          <button className="included-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
            {t(open ? "hideIncluded" : "showIncluded", { count: included.length })}
          </button>
        )}
        {open && (
          <ul className="cart-contents">
            {included.map((id) => (
              <li key={id}>
                <span>{(() => { const p = getProductById(id); return p ? ct.name(p) : t("unavailable"); })()}</span>
                <strong>× {line.type === "custom_bundle" ? line.quantities[id] || 0 : 1}</strong>
              </li>
            ))}
          </ul>
        )}
        <div className="cart-item-row">
          <div className="quantity-control" role="group" aria-label={t("qty", { name })}>
            <button aria-label={t("qtyDown", { name })} disabled={line.quantity <= 1} onClick={() => onChange(line.lineId, -1)}>
              <Minus size={15} />
            </button>
            <span key={line.quantity} className="qty-value">
              {line.quantity}
            </span>
            <button aria-label={t("qtyUp", { name })} onClick={() => onChange(line.lineId, 1)}>
              <Plus size={15} />
            </button>
          </div>
          <div className="cart-line-price">
            {line.quantity > 1 && <span>{t("perUnit", { price: formatEuroPrice(unit) })}</span>}
            <strong>{formatEuroPrice(total)}</strong>
          </div>
        </div>
        {line.type === "custom_bundle" && (
          <Link className="edit-pack-link" href={`/build-pack?edit=${encodeURIComponent(line.lineId)}`}>
            {t("editPack")}
          </Link>
        )}
        {line.type === "bundle" && bundle && (
          <Link className="edit-pack-link" href={`/packs/${bundle.category_id}/${bundle.tier}`}>
            {t("changeSize")}
          </Link>
        )}
      </div>
      <button
        className="remove-button"
        onClick={() => {
          setLeaving(true);
          window.setTimeout(() => onRemove(line.lineId), 240);
        }}
        aria-label={t("remove", { name })}
      >
        <Trash2 size={17} />
      </button>
    </li>
  );
}
