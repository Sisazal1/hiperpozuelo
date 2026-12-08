"use client";
import { Link } from "@/i18n/routing";
import { useEffect, useRef, useState } from "react";
import { Check, ShieldCheck, Store, Truck } from "lucide-react";
import { zoneFor, type DeliveryMethod } from "@/config/commerce";
import { pricedItems, subscriptionConfig, subscriptionQuote } from "@/config/subscription";
import { useTranslations } from "next-intl";
import { useCents, useDate } from "@/i18n/format";
import { useCatalogT } from "@/i18n/catalog";
import { hasAccountFlag } from "@/lib/account-client";
import { readDraft, saveDraft, type Draft } from "@/lib/subscription-draft";
import { WeeksPicker, subscriptionPost, useSubError } from "./parts";

const EMPTY = { name: "", phone: "", email: "", postalCode: "", line: "", note: "" };
type Form = typeof EMPTY;

export default function SubscribeForm() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [delivery, setDelivery] = useState<DeliveryMethod>("collect");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const t = useTranslations("subForm");
  const tc = useTranslations("checkout");
  const ts = useTranslations("subs");
  const cents = useCents();
  const date = useDate();
  const ct = useCatalogT();
  const se = useSubError();
  useEffect(() => {
    setDraft(readDraft());
    if (new URLSearchParams(location.search).has("cancelada")) setError("cancelled");
    if (!hasAccountFlag()) return;
    fetch("/api/account/me")
      .then((r) => r.json())
      .then(({ customer: c, addresses }) => {
        if (!c) return;
        const a = addresses?.[0];
        setForm((f) => ({ name: f.name || c.name || "", email: f.email || c.email || "", phone: f.phone || c.phone || "", line: f.line || a?.line || "", postalCode: f.postalCode || a?.postal_code || "", note: f.note || a?.note || "" }));
      })
      .catch(() => {});
  }, []);
  if (!draft) return <div className="skeleton-block" style={{ height: 420 }} aria-hidden="true" />;
  const priced = pricedItems(draft.items);
  const quote = subscriptionQuote(priced, delivery);
  if (!priced.length || quote.missing)
    return (
      <div className="refill-empty">
        <p>{priced.length ? t("minCycle", { min: cents(subscriptionConfig.minAfterDiscount * 100) }) : t("nothing")}</p>
        <Link className="btn btn-secondary" href="/reposicion">
          {t("choose")}
        </Link>
      </div>
    );
  const zone = zoneFor(form.postalCode);
  const next = date(new Date(Date.now() + draft.weeks * 7 * 86400_000));
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = k === "postalCode" ? e.target.value.replace(/\D/g, "").slice(0, 5) : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors(({ [k]: _, ...rest }) => rest);
  };
  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={`co-field co-field-${k}`}>
      <label htmlFor={`su-${k}`}>{label}</label>
      <input id={`su-${k}`} value={form[k]} onChange={set(k)} aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `su-${k}-err` : undefined} {...props} />
      {errors[k] && (
        <p className="field-error" id={`su-${k}-err`} role="alert">
          {errors[k]}
        </p>
      )}
    </div>
  );
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const consent = (e.currentTarget.elements.namedItem("consent") as HTMLInputElement).checked;
    setBusy(true);
    setError("");
    setErrors({});
    const r = await subscriptionPost("start", {
      items: draft.items,
      weeks: draft.weeks,
      delivery,
      consent,
      customer: { name: form.name, email: form.email, phone: form.phone },
      address: { line: form.line, postalCode: form.postalCode, note: form.note },
    });
    if (r.url) {
      location.assign(r.url);
      return;
    }
    setBusy(false);
    if (r.fields) {
      setErrors(Object.fromEntries(Object.entries(r.fields).map(([k, v]) => [k, se.field(k, v)])));
      document.getElementById(`su-${Object.keys(r.fields)[0]}`)?.focus();
    } else setError(se.error(r.error));
  };
  return (
    <form className="checkout-single" onSubmit={submit} noValidate ref={formRef}>
      <section className="checkout-order-review co-form">
        <h1>{t("title")}</h1>
        <fieldset className="co-block">
          <legend>{tc("legendYou")}</legend>
          <div className="co-grid">
            {field("name", tc("name"), { autoComplete: "name", required: true })}
            {field("phone", tc("phone"), { type: "tel", inputMode: "tel", autoComplete: "tel", required: true })}
            {field("email", tc("email"), { type: "email", inputMode: "email", autoComplete: "email", required: true })}
          </div>
        </fieldset>
        <fieldset className="co-block">
          <legend>{t("legendDelivery")}</legend>
          <div className="co-options">
            <label className="co-option">
              <input type="radio" name="delivery" value="collect" checked={delivery === "collect"} onChange={() => setDelivery("collect")} />
              <span className="co-option-body">
                <strong>
                  <Store size={17} aria-hidden="true" /> {tc("pickup")}
                </strong>
                <small>{tc("pickupWhereQr")}</small>
              </span>
              <b>{tc("free")}</b>
            </label>
            {subscriptionConfig.deliveryMethods.includes("delivery") && (
            <label className="co-option">
              <input type="radio" name="delivery" value="delivery" checked={delivery === "delivery"} onChange={() => setDelivery("delivery")} />
              <span className="co-option-body">
                <strong>
                  <Truck size={17} aria-hidden="true" /> {tc("delivery")}
                </strong>
                <small>{tc("deliveryWhere")}</small>
              </span>
              <b>{subscriptionQuote(priced, "delivery").shipping ? cents(subscriptionQuote(priced, "delivery").shipping) : tc("free")}</b>
            </label>
            )}
          </div>
          {delivery === "delivery" && (
            <div className="co-grid co-address">
              {field("postalCode", tc("postalCode"), { inputMode: "numeric", autoComplete: "postal-code", required: true })}
              {field("line", tc("line"), { autoComplete: "street-address", required: true })}
              {field("note", tc("note"))}
              {form.postalCode.length === 5 && !errors.postalCode && (
                <p className={`co-zone ${zone ? "is-ok" : "is-out"}`} role="status">
                  {zone ? (
                    <>
                      <Check size={15} aria-hidden="true" /> {tc("zoneOk", { zone })}
                    </>
                  ) : (
                    tc("zoneOut")
                  )}
                </p>
              )}
            </div>
          )}
        </fieldset>
        <div className="co-block">
          <WeeksPicker
            legend={t("legendWeeks")}
            value={draft.weeks}
            onChange={(weeks) => {
              setDraft({ ...draft, weeks });
              saveDraft({ ...draft, weeks });
            }}
          />
        </div>
      </section>
      <aside className="checkout-sidebar" aria-label={t("summary")}>
        <h2 className="co-summary-title">{t("beforePay")}</h2>
        <ul className="refill-lines">
          {priced.map((i) => (
            <li key={i.id}>
              <span>
                {i.n} × {ct.name({ id: i.id, name_es: i.name })}
              </span>
              <b>{cents(i.unit * i.n)}</b>
            </li>
          ))}
        </ul>
        <div className="checkout-breakdown">
          <div>
            <span>{t("discount")}</span>
            <strong>-{cents(quote.discount)}</strong>
          </div>
          <div>
            <span>{delivery === "collect" ? tc("pickupShort") : tc("shipping")}</span>
            <strong>{quote.shipping ? cents(quote.shipping) : tc("free")}</strong>
          </div>
          <div className="checkout-total" aria-live="polite">
            <span>{t("todayEach")}</span>
            <strong>{cents(quote.total)}</strong>
          </div>
        </div>
        <dl className="refill-terms">
          <div>
            <dt>{ts("frequency")}</dt>
            <dd>{ts("weeksN", { weeks: draft.weeks })}</dd>
          </div>
          <div>
            <dt>{t("nextCharge")}</dt>
            <dd>{next}</dd>
          </div>
          <div>
            <dt>{t("howCancel")}</dt>
            <dd>{t("howCancelText")}</dd>
          </div>
        </dl>
        <label className="acc-check">
          <input type="checkbox" name="consent" id="su-consent" aria-describedby={errors.consent ? "su-consent-err" : undefined} />
          <span>
            {t("consent", { amount: cents(quote.total), weeks: draft.weeks })}
          </span>
        </label>
        {errors.consent && (
          <p className="field-error" id="su-consent-err" role="alert">
            {errors.consent}
          </p>
        )}
        {error && (
          <div className="checkout-error" role="alert">
            {error === "cancelled" ? t("cancelled") : error}
          </div>
        )}
        <button type="submit" className={`summary-cta checkout-pay ${busy ? "is-loading" : ""}`} disabled={busy} aria-busy={busy}>
          {busy ? tc("opening") : t("pay", { total: cents(quote.total) })}
        </button>
        <p className="checkout-trust">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>{t("trust")}</span>
        </p>
        <p className="co-legal">
          {t.rich("legal", { terms: (c) => <Link href="/condiciones#suscripcion">{c}</Link>, privacy: (c) => <Link href="/privacidad">{c}</Link>, returns: (c) => <Link href="/envios-y-devoluciones">{c}</Link> })}
        </p>
      </aside>
    </form>
  );
}
