"use client";
import { Link } from "@/i18n/routing";
import { useRouter } from "@/i18n/routing";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, CreditCard, HandCoins, ShieldCheck, Store, Truck } from "lucide-react";
import { useStore, type CartLine } from "@/state/store";
import { getBundleById } from "@/lib/catalog/bundles";
import { getProductById } from "@/lib/catalog/products";
import { useLocale, useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice } from "@/i18n/format";
import { commerceConfig, ordersEnabled, paymentRules, zoneFor } from "@/config/commerce";
import { cartSummary, lineTotal } from "@/lib/cart/totals";
import { useTweenedNumber } from "@/components/motion/hooks";
import ProductVisual from "@/components/catalog/ProductVisual";
import PaymentMarks, { methodNames, usePaymentMethods } from "@/components/orders/PaymentMarks";
import { siteConfig } from "@/config/site";
import { saveLocalOrder } from "@/lib/orders";
import { track } from "@/lib/track";
import { pointsConfig } from "@/config/points";
import PointsNote from "@/components/points/PointsNote";
import { hasAccountFlag } from "@/lib/account-client";
import { ClaimOrder } from "@/components/account/forms";
import "../account/account.css";

type Delivery = "delivery" | "collect";
type Payment = "online" | "later";
type Form = { name: string; email: string; phone: string; line: string; postalCode: string; note: string };
type PaidOrder = {
  id: string;
  code: string | null;
  token: string | null;
  owned?: boolean;
  points?: number;
  payment_reference: string | null;
  amount_total: number | null;
  customer_email: string | null;
  payment_status: string;
  payment_method: string;
  wallet: string | null;
  delivery: Delivery;
  shipping: { line1?: string | null; postal_code?: string | null; city?: string | null } | null;
  line_items: { description: string | null; quantity: number | null; amount_total: number | null }[];
};
const EMPTY: Form = { name: "", email: "", phone: "", line: "", postalCode: "", note: "" };
const DRAFT = "hp-checkout-draft";
const METHOD: Record<string, string> = { klarna: "Klarna", link: "Link", bizum: "Bizum", paypal: "PayPal" };
const WALLET: Record<string, string> = { apple_pay: "Apple Pay", google_pay: "Google Pay" };

export default function CheckoutPage() {
  const t = useTranslations("checkout");
  const tp = useTranslations("points");
  const locale = useLocale();
  const formatEuroPrice = usePrice();
  const pointsLabel = (n: number) => tp("pts", { n });
  const store = useStore();
  const router = useRouter();
  const [delivery, setDelivery] = useState<Delivery>("delivery");
  const [payment, setPayment] = useState<Payment>("online");
  const [form, setForm] = useState<Form>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [error, setError] = useState("");
  const [paid, setPaid] = useState<PaidOrder | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const creating = useRef(false);
  const requestKey = useRef("");
  const counted = useRef(false);
  const methods = usePaymentMethods();
  const [points, setPoints] = useState<number | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const cartSub = cartSummary(store.cart).subtotal;
  const canRedeem = points !== null && points >= pointsConfig.reward.points && cartSub >= pointsConfig.minSubtotal && !store.discountCode;
  const redeeming = usePoints && canRedeem;
  const totals = cartSummary(store.cart, store.discountCode, delivery, redeeming ? pointsConfig.reward.euros : 0);
  const surcharge = payment === "later" && delivery === "delivery" ? paymentRules.codSurcharge : 0;
  const total = totals.finalTotal + surcharge;
  const animatedTotal = useTweenedNumber(total);
  const codTooHigh = delivery === "delivery" && total > paymentRules.codMax;
  const laterOk = Boolean(methods?.later) && !codTooHigh;
  const zone = zoneFor(form.postalCode);

  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT) || "null");
      if (d?.form) setForm({ ...EMPTY, ...d.form });
      if (d?.delivery === "collect") setDelivery("collect");
    } catch {}
    // Con sesión, rellena lo que esté vacío. Sin sesión no se pregunta nada.
    if (!hasAccountFlag()) return;
    fetch("/api/account/me")
      .then((r) => r.json())
      .then(({ customer: c, addresses, points: p }) => {
        if (!c) return;
        setPoints(typeof p === "number" ? p : null);
        const a = addresses?.[0];
        setForm((f) => ({
          name: f.name || c.name || "",
          email: f.email || c.email || "",
          phone: f.phone || c.phone || "",
          line: f.line || a?.line || "",
          postalCode: f.postalCode || a?.postal_code || "",
          note: f.note || a?.note || "",
        }));
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ form, delivery }));
    } catch {}
  }, [form, delivery]);
  useEffect(() => {
    if (payment === "later" && methods && !laterOk) setPayment("online");
  }, [payment, methods, laterOk]);
  useEffect(() => {
    if (store.hydrated && store.cart.length && !counted.current && !location.search.includes("session_id")) {
      counted.current = true;
      track("checkout_start");
    }
  }, [store.hydrated, store.cart.length]);

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const id = p.get("session_id");
    if (p.get("canceled") === "1") setError(t("canceled"));
    if (!id) return;
    setConfirming(true);
    fetch(`/api/checkout?session_id=${encodeURIComponent(id)}`)
      .then(async (r) => (r.ok ? r.json() : null))
      .then((d: PaidOrder | null) => {
        if (d?.payment_status !== "paid") throw new Error("unpaid");
        setPaid(d);
        saveLocalOrder({
          id: d.id,
          code: d.code ?? undefined,
          token: d.token ?? undefined,
          createdAt: new Date().toISOString(),
          amount: (d.amount_total || 0) / 100,
          items: (d.line_items || []).reduce((n, l) => n + (l.quantity || 0), 0),
          delivery: d.delivery,
        });
        store.clearCart();
        store.removeDiscountCode();
        sessionStorage.removeItem(DRAFT);
      })
      .catch(() => setError(t("confirmFailed")))
      .finally(() => setConfirming(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = k === "postalCode" ? e.target.value.replace(/\D/g, "").slice(0, 5) : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (fieldErrors[k]) setFieldErrors(({ [k]: _, ...rest }) => rest);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating.current || !store.cart.length) return;
    creating.current = true;
    setLoading(true);
    setError("");
    setFieldErrors({});
    requestKey.current ||= crypto.randomUUID();
    try {
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lines: store.cart,
          delivery,
          payment,
          discountCode: store.discountCode,
          usePoints: redeeming,
          customer: { name: form.name, email: form.email, phone: form.phone },
          address: { line: form.line, postalCode: form.postalCode, note: form.note },
          requestKey: requestKey.current,
          locale,
        }),
      });
      const d = await r.json();
      if (d.url) {
        track("payment_start");
        location.assign(d.url);
        return;
      }
      if (d.order) {
        track("payment_start");
        saveLocalOrder({
          id: d.order,
          token: d.order,
          createdAt: new Date().toISOString(),
          amount: total,
          items: store.cartCount,
          delivery,
        });
        store.clearCart();
        store.removeDiscountCode();
        sessionStorage.removeItem(DRAFT);
        router.push(`/pedido/${d.order}?nuevo=1`);
        return;
      }
      requestKey.current = "";
      if (d.error === "invalid_fields") {
        // Un mensaje por campo, en el idioma de la página (el servidor solo dice qué campo falla).
        setFieldErrors(Object.fromEntries(Object.keys(d.fields).map((k) => [k, t.has(`fieldErrors.${k}`) ? t(`fieldErrors.${k}` as "fieldErrors.name") : String(d.fields[k])])));
        const first = Object.keys(d.fields)[0];
        document.getElementById(`co-${first}`)?.focus();
        return;
      }
      const messages: Record<string, string> = {
        payment_unavailable: t("errors.payment_unavailable"),
        later_unavailable: t("errors.later_unavailable"),
        cod_limit: t("errors.cod_limit", { max: formatEuroPrice(paymentRules.codMax) }),
        points_balance: t("errors.points_balance"),
        points_min: t("errors.points_min", { min: formatEuroPrice(pointsConfig.minSubtotal) }),
        points_coupon: t("errors.points_coupon"),
        points_account: t("errors.points_account"),
        too_many_open: t("errors.too_many_open"),
        out_of_stock: t("errors.out_of_stock", { items: (d.items || []).map((i: { name: string; available: number }) => `${i.name} (${i.available})`).join(", ") }),
      };
      setError(messages[d.error] ?? t("errors.generic"));
    } catch {
      setError(t("errors.offline"));
    } finally {
      creating.current = false;
      setLoading(false);
    }
  };

  if (paid)
    return (
      <div className="checkout-page">
        <Confirmation order={paid} />
      </div>
    );
  if (!store.hydrated || confirming)
    return (
      <div className="checkout-page">
        <div className="skeleton-block" style={{ height: 320, maxWidth: 1100, margin: "48px auto" }} aria-hidden="true" />
        <h1 className="sr-only">{confirming ? t("confirming") : t("title")}</h1>
      </div>
    );
  if (!store.cart.length)
    return (
      <div className="checkout-page">
        <div className="empty-commerce checkout-empty">
          <h1>{t("empty")}</h1>
          <Link href="/shop" className="btn btn-primary">
            {t("explore")}
          </Link>
        </div>
        {error && (
          <div className="checkout-error" role="alert">
            {error}
          </div>
        )}
      </div>
    );

  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={`co-field co-field-${k}`}>
      <label htmlFor={`co-${k}`}>{label}</label>
      <input
        id={`co-${k}`}
        value={form[k]}
        onChange={set(k)}
        aria-invalid={Boolean(fieldErrors[k])}
        aria-describedby={fieldErrors[k] ? `co-${k}-err` : undefined}
        {...props}
      />
      {fieldErrors[k] && (
        <p className="field-error" id={`co-${k}-err`} role="alert">
          {fieldErrors[k]}
        </p>
      )}
    </div>
  );

  const shippingPrice = cartSummary(store.cart, store.discountCode, "delivery", redeeming ? pointsConfig.reward.euros : 0).shippingCost;
  return (
    <div className="checkout-page">
      <header className="checkout-header">
        <span>
          <ShieldCheck size={16} aria-hidden="true" /> {t("secureNoAccount")}
        </span>
        <Link href="/cart">{t("backToCart")}</Link>
      </header>
      <ol className="co-steps" aria-label={t("progress")}>
        <li data-state="done">
          <Check size={14} aria-hidden="true" /> {t("stepCart")}
        </li>
        <li data-state="current" aria-current="step">
          {t("stepDelivery")}
        </li>
        <li>{t("stepConfirm")}</li>
      </ol>
      <form className="checkout-single" onSubmit={submit} noValidate>
        <section className="checkout-order-review co-form">
          <h1>{t("stepDelivery")}</h1>

          <fieldset className="co-block">
            <legend>{t("legendYou")}</legend>
            <div className="co-grid">
              {field("name", t("name"), { autoComplete: "name", required: true })}
              {field("phone", t("phone"), { type: "tel", inputMode: "tel", autoComplete: "tel", required: true })}
              {field("email", t("email"), { type: "email", inputMode: "email", autoComplete: "email", required: true })}
            </div>
          </fieldset>

          <fieldset className="co-block">
            <legend>{t("legendDelivery")}</legend>
            <div className="co-options">
              <label className="co-option">
                <input type="radio" name="delivery" value="collect" checked={delivery === "collect"} onChange={() => setDelivery("collect")} />
                <span className="co-option-body">
                  <strong>
                    <Store size={17} aria-hidden="true" /> {t("pickup")}
                  </strong>
                  <small>{ordersEnabled ? t("pickupWhereQr") : t("pickupWhere")}</small>
                </span>
                <b>{commerceConfig.collectionFee ? formatEuroPrice(commerceConfig.collectionFee) : t("free")}</b>
              </label>
              <label className="co-option">
                <input type="radio" name="delivery" value="delivery" checked={delivery === "delivery"} onChange={() => setDelivery("delivery")} />
                <span className="co-option-body">
                  <strong>
                    <Truck size={17} aria-hidden="true" /> {t("delivery")}
                  </strong>
                  <small>{t("deliveryWhere")}</small>
                </span>
                <b>{shippingPrice ? formatEuroPrice(shippingPrice) : t("free")}</b>
              </label>
            </div>
            {delivery === "delivery" && (
              <div className="co-grid co-address">
                {field("postalCode", t("postalCode"), { inputMode: "numeric", autoComplete: "postal-code", required: true })}
                {field("line", t("line"), { autoComplete: "street-address", required: true })}
                {field("note", t("note"))}
                {form.postalCode.length === 5 && !fieldErrors.postalCode && (
                  <p className={`co-zone ${zone ? "is-ok" : "is-out"}`} role="status">
                    {zone ? (
                      <>
                        <Check size={15} aria-hidden="true" /> {t("zoneOk", { zone })}
                      </>
                    ) : (
                      t("zoneOut")
                    )}
                  </p>
                )}
              </div>
            )}
            {delivery === "collect" && siteConfig.collection && (
              <p className="checkout-info">
                {siteConfig.collection}
                {siteConfig.openingHours ? ` · ${siteConfig.openingHours}` : ""}
              </p>
            )}
          </fieldset>

          <fieldset className="co-block">
            <legend>{t("legendPay")}</legend>
            <div className="co-options">
              <label className="co-option">
                <input type="radio" name="payment" value="online" checked={payment === "online"} onChange={() => setPayment("online")} />
                <span className="co-option-body">
                  <strong>
                    <CreditCard size={17} aria-hidden="true" /> {t("payOnline")}
                  </strong>
                  {methods && <PaymentMarks keys={methodNames(methods).filter((k) => k !== "klarna" || total >= paymentRules.klarnaMin)} />}
                </span>
              </label>
              {methods?.later && (
                <label className={`co-option ${codTooHigh ? "is-disabled" : ""}`}>
                  <input
                    type="radio"
                    name="payment"
                    value="later"
                    checked={payment === "later"}
                    disabled={codTooHigh}
                    onChange={() => setPayment("later")}
                  />
                  <span className="co-option-body">
                    <strong>
                      <HandCoins size={17} aria-hidden="true" /> {delivery === "collect" ? t("payAtPickup") : t("payCod")}
                    </strong>
                    {codTooHigh ? (
                      <small>{t("codUpTo", { max: formatEuroPrice(paymentRules.codMax) })}</small>
                    ) : (
                      <>
                        <small>{delivery === "collect" ? t("atCounter") : t("atDoor")}</small>
                        <PaymentMarks keys={["visa", "mastercard", "bizum", "cash"]} label={t("laterMethods")} />
                      </>
                    )}
                  </span>
                  {delivery === "delivery" && !codTooHigh && paymentRules.codSurcharge > 0 && <b>+{formatEuroPrice(paymentRules.codSurcharge)}</b>}
                </label>
              )}
            </div>
          </fieldset>
        </section>

        <aside className="checkout-sidebar" aria-label={t("summary")}>
          <h2 className="co-summary-title">{t("yourOrder")}</h2>
          <div className="co-lines">
            {store.cart.map((line) => (
              <CheckoutLine key={line.lineId} line={line} />
            ))}
          </div>
          <div className="checkout-breakdown">
            <div>
              <span>{t("subtotal")}</span>
              <strong>{formatEuroPrice(totals.subtotal)}</strong>
            </div>
            {totals.discount > 0 && (
              <div>
                <span>{t("discount", { what: redeeming ? pointsLabel(pointsConfig.reward.points) : store.discountCode })}</span>
                <strong>-{formatEuroPrice(totals.discount)}</strong>
              </div>
            )}
            <div>
              <span>{delivery === "collect" ? t("pickupShort") : t("shipping")}</span>
              <strong>{totals.shippingCost ? formatEuroPrice(totals.shippingCost) : t("free")}</strong>
            </div>
            {surcharge > 0 && (
              <div>
                <span>{t("codLine")}</span>
                <strong>{formatEuroPrice(surcharge)}</strong>
              </div>
            )}
            <div className="checkout-total">
              <span>{t("totalVat")}</span>
              <strong>{formatEuroPrice(animatedTotal)}</strong>
            </div>
          </div>
          {points !== null && points >= pointsConfig.reward.points && (
            <label className="pts-redeem">
              <input type="checkbox" checked={redeeming} disabled={!canRedeem} onChange={(e) => setUsePoints(e.target.checked)} />
              <span>
                {t("usePoints", { points: pointsLabel(pointsConfig.reward.points), euros: formatEuroPrice(pointsConfig.reward.euros) })}
                <small>
                  {store.discountCode
                    ? t("pointsNoStack", { code: store.discountCode })
                    : cartSub < pointsConfig.minSubtotal
                      ? t("pointsFrom", { min: formatEuroPrice(pointsConfig.minSubtotal) })
                      : t("pointsHave", { points: pointsLabel(points) })}
                </small>
              </span>
            </label>
          )}
          <PointsNote goodsCents={Math.round(totals.discountedSubtotal * 100)} />
          {error && (
            <div className="checkout-error" role="alert">
              {error}
            </div>
          )}
          <button type="submit" className={`summary-cta checkout-pay ${loading ? "is-loading" : ""}`} disabled={loading} aria-busy={loading}>
            {loading && <span className="spinner" aria-hidden="true" />}
            {loading
              ? payment === "online"
                ? t("opening")
                : t("confirmingShort")
              : payment === "online"
                ? t("pay", { total: formatEuroPrice(total) })
                : t("orderWithPayment")}
            <ChevronRight size={18} aria-hidden="true" className="flip-rtl" />
          </button>
          <p className="checkout-trust">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>
              {payment === "online"
                ? t("trustOnline")
                : delivery === "collect"
                  ? t("trustPickup")
                  : t("trustCod")}{" "}
              <Link href="/pago-seguro">{t("howProtect")}</Link>
            </span>
          </p>
          <p className="co-legal">
            {t.rich("legal", {
              terms: (c) => <Link href="/condiciones">{c}</Link>,
              privacy: (c) => <Link href="/privacidad">{c}</Link>,
              returns: (c) => <Link href="/envios-y-devoluciones">{c}</Link>,
            })}
          </p>
        </aside>
      </form>
    </div>
  );
}

function CheckoutLine({ line }: { line: CartLine }) {
  const p = line.type === "product" ? getProductById(line.productId) : undefined;
  const b = line.type === "bundle" ? getBundleById(line.bundleId) : undefined;
  const t = useTranslations("checkout");
  const ct = useCatalogT();
  const formatEuroPrice = usePrice();
  const name = p ? ct.name(p) : b ? ct.bundle(b) : t("customPack");
  const categoryId = p?.category_id ?? b?.category_id ?? (line.type === "custom_bundle" ? line.categoryId : undefined) ?? "kitchen";
  return (
    <article className="checkout-review-line">
      <ProductVisual categoryId={categoryId} subcategory={p?.subcategory} image={p?.image ?? b?.image} name={name} size="sm" />
      <div>
        <strong>{name}</strong>
        <small>
          {line.type === "product" ? p && ct.sub(p.subcategory) : t("pack")} · {t("units", { count: line.quantity })}
        </small>
      </div>
      <b>{formatEuroPrice(lineTotal(line))}</b>
    </article>
  );
}

function Confirmation({ order }: { order: PaidOrder }) {
  const a = order.shipping;
  const t = useTranslations("checkout");
  const formatEuroPrice = usePrice();
  return (
    <div className="confirmation">
      <div className="success-icon">
        <Check />
      </div>
      <span className="eyebrow">{t("paidEyebrow")}</span>
      <h1>{t("thanks")}</h1>
      <p>
        {t("orderLabel")} <strong>{order.code ?? order.id.slice(-8)}</strong>
        {order.payment_reference && (
          <>
            {" "}
            · {t("paymentRef")} <strong className="mono">{order.payment_reference}</strong>
          </>
        )}
      </p>
      <div className="confirmation-card">
        <div>
          <span>{t("amount")}</span>
          <strong>{formatEuroPrice((order.amount_total || 0) / 100)}</strong>
        </div>
        <div>
          <span>{t("method")}</span>
          <strong>{(order.wallet && WALLET[order.wallet]) || (order.payment_method === "card" ? t("card") : METHOD[order.payment_method]) || t("onlinePayment")}</strong>
        </div>
        <div>
          <span>{t("deliveryLabel")}</span>
          <strong>{order.delivery === "collect" ? t("pickup") : a ? `${a.line1 || ""}, ${a.postal_code || ""} ${a.city || ""}` : t("delivery")}</strong>
        </div>
      </div>
      <div className="confirmation-items">
        <h2>{t("summaryShort")}</h2>
        {order.line_items.map((i, n) => (
          <div className="confirmation-line" key={`${i.description}-${n}`}>
            <span>
              {i.quantity} × {i.description}
            </span>
            <strong>{formatEuroPrice((i.amount_total || 0) / 100)}</strong>
          </div>
        ))}
      </div>
      <div className="confirmation-actions">
        {order.token && (
          <Link href={`/pedido/${order.token}`} className="btn btn-primary">
            {t("track")}
          </Link>
        )}
        <Link href="/shop" className="btn btn-secondary">
          {t("continue")}
        </Link>
      </div>
      {order.token && !order.owned && <ClaimOrder token={order.token} email={order.customer_email} points={order.points} />}
    </div>
  );
}
