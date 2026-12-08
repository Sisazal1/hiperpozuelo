"use client";
import { useState } from "react";
import { minFor, pricedItems, subscriptionConfig, subscriptionQuote, type SubItem } from "@/config/subscription";
import type { DeliveryMethod } from "@/config/commerce";
import { RefillList, WeeksPicker, subscriptionPost, toItems, toQty, useSubError } from "./parts";
import { useLocale, useTranslations } from "next-intl";
import { useCents } from "@/i18n/format";
import { localizePath, type Locale } from "@/i18n/locales";

export default function Manage({ token, status, items, weeks, delivery, legacy, canLink }: { token: string; status: string; items: SubItem[]; weeks: number; delivery: DeliveryMethod; legacy: boolean; canLink: boolean }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [qty, setQty] = useState(toQty(items));
  const [ids] = useState(() => [...new Set([...items.map((i) => i.id), ...subscriptionConfig.eligible])]);
  const [every, setEvery] = useState(weeks);
  const t = useTranslations("manage");
  const ta = useTranslations("acc");
  const cents = useCents();
  const se = useSubError();
  const locale = useLocale() as Locale;
  const run = async (action: string, body: object = {}) => {
    if (busy) return;
    setBusy(action);
    setError("");
    const r = await subscriptionPost(action, { token, ...body });
    if (r.url) location.assign(r.url);
    else if (r.error) {
      setError(se.error(r.error));
      setBusy("");
    } else location.assign(localizePath(`/suscripcion/${token}`, locale) + `?hecho=${action}`);
  };
  const btn = (action: string, label: string) => (
    <button type="button" className="btn btn-secondary" disabled={Boolean(busy)} aria-busy={busy === action} onClick={() => run(action)}>
      {busy === action ? ta("busy") : label}
    </button>
  );
  const quote = subscriptionQuote(pricedItems(toItems(qty)), delivery, legacy);
  if (status === "cancelled") return null;
  return (
    <section className="sub-manage" aria-labelledby="gestion">
      <h2 id="gestion">{t("title")}</h2>
      <div className="sub-actions">
        {status === "active" && btn("skip", t("skip"))}
        {status === "active" && btn("pause", t("pause"))}
        {status === "paused" && btn("resume", t("resume"))}
        {status === "active" && (
          <button type="button" className="btn btn-secondary" aria-expanded={editing} onClick={() => setEditing(!editing)}>
            {t("change")}
          </button>
        )}
        {btn("portal", t("portal"))}
        {canLink && btn("link", ta("addToAccount"))}
      </div>
      {editing && (
        <div className="sub-edit">
          <RefillList qty={qty} onChange={setQty} subs only={ids} />
          <WeeksPicker value={every} onChange={setEvery} name="nueva-frecuencia" />
          <p className="refill-total" aria-live="polite">
            <span>{quote.shipping ? t("fromNextShip") : t("fromNext")}</span>
            <strong>{cents(quote.total)}</strong>
          </p>
          <button type="button" className="btn btn-ink" disabled={Boolean(busy) || quote.missing > 0} onClick={() => run("change", { items: toItems(qty), weeks: every })}>
            {quote.missing ? t("missing", { amount: cents(quote.missing), min: cents(minFor(legacy) * 100) }) : busy === "change" ? ta("busy") : t("accept", { total: cents(quote.total) })}
          </button>
        </div>
      )}
      <div className="sub-cancel">
        {asking ? (
          <>
            <p>{t("cancelText")}</p>
            <div className="sub-actions">
              {btn("cancel", t("yesCancel"))}
              <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>
                {t("keep")}
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="acc-link" onClick={() => setAsking(true)}>
            {t("cancel")}
          </button>
        )}
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
