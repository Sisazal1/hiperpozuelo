"use client";
import { useRouter } from "@/i18n/routing";
import { useEffect, useState } from "react";
import { ArrowRight, Check, ShoppingBag } from "lucide-react";
import { pricedItems, subscriptionConfig, subscriptionQuote } from "@/config/subscription";
import { useStore } from "@/state/store";
import { readDraft, saveDraft } from "@/lib/subscription-draft";
import { PayRow, ShippingBox, stickyColumn, useAvailability } from "@/components/pdp/parts";
import { useAddedFeedback } from "@/components/motion/hooks";
import { RefillList, WeeksPicker, toItems, toQty } from "./parts";
import { useTranslations } from "next-intl";
import { useCents } from "@/i18n/format";

export default function Refill() {
  const router = useRouter();
  const { addProduct } = useStore();
  const { soldOut, subscriptions } = useAvailability();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [subs, setSubs] = useState(false);
  const [weeks, setWeeks] = useState<number>(subscriptionConfig.defaultWeeks);
  const [added, flash] = useAddedFeedback();
  const t = useTranslations("refill");
  const tp = useTranslations("pdp");
  const cents = useCents();
  useEffect(() => {
    const d = readDraft();
    const p = new URLSearchParams(location.search);
    const art = p.get("art") ?? "";
    const refill = subscriptionConfig.eligible as readonly string[];
    const start = toQty(d.items.filter((i) => refill.includes(i.id)));
    if (refill.includes(art)) start[art] = Math.max(start[art] ?? 0, Math.min(subscriptionConfig.maxQuantity, Math.max(1, Math.floor(Number(p.get("n"))) || 1)));
    setQty(start);
    setWeeks(d.weeks);
  }, []);
  useEffect(() => {
    if (Object.keys(qty).length) saveDraft({ items: toItems(qty), weeks });
  }, [qty, weeks]);

  const items = toItems(qty).filter((i) => !soldOut.includes(i.id));
  const quote = subscriptionQuote(pricedItems(items), "collect");
  const on = subs && subscriptions;
  const total = on ? quote.goods : quote.subtotal;
  const reason = !items.length ? t("pickOne") : on && quote.missing ? t("addMore", { amount: cents(quote.missing), min: cents(subscriptionConfig.minAfterDiscount * 100) }) : "";
  const go = () => {
    if (on) {
      saveDraft({ items, weeks });
      router.push("/reposicion/suscripcion");
      return;
    }
    for (const i of items) for (let k = 0; k < i.n; k++) addProduct(i.id);
    flash();
  };
  return (
    <div className="pdp refill">
      <div className="pdp-col">
        <div className="pdp-head">
          <div>
            <h1>{t("title")}</h1>
            <p className="pdp-sub">{t("sub")}</p>
          </div>
        </div>
        <RefillList qty={qty} onChange={setQty} subs={on} soldOut={soldOut} />
      </div>
      <div className="pdp-col pdp-panel">
        <div className="pdp-inner" ref={stickyColumn}>
          <fieldset className="refill-mode">
            <legend>{t("how")}</legend>
            <label>
              <input type="radio" name="modo" checked={!on} onChange={() => setSubs(false)} />
              <span>
                <strong>{t("once")}</strong>
              </span>
              <b>{cents(quote.subtotal)}</b>
            </label>
            {subscriptions && (
              <label>
                <input type="radio" name="modo" checked={on} onChange={() => setSubs(true)} />
                <span>
                  <strong>{t("subs", { pct: subscriptionConfig.discountRate * 100 })}</strong>
                </span>
                <b>{cents(quote.goods)}</b>
              </label>
            )}
            {on && (
              <div className="refill-more">
                <ul>
                  <li>
                    <Check size={18} aria-hidden="true" /> {t("perk1")}
                  </li>
                  <li>
                    <Check size={18} aria-hidden="true" /> {t("perk2")}
                  </li>
                  <li>
                    <Check size={18} aria-hidden="true" /> {t("perk3")}
                  </li>
                </ul>
                <WeeksPicker value={weeks} onChange={setWeeks} />
              </div>
            )}
          </fieldset>
          <p className="refill-total" aria-live="polite">
            <span>{on ? t("totalCycle") : t("total")}</span>
            <strong>{cents(total)}</strong>
          </p>
          <button type="button" className={`btn btn-primary btn-lg btn-block add-main ${added ? "is-added" : ""}`} onClick={go} disabled={Boolean(reason)}>
            {reason || (
              <>
                <span className="add-main-label">
                  {on ? null : added ? <Check size={18} /> : <ShoppingBag size={18} />}
                  {on ? t("continue") : added ? t("added") : t("add")}
                  {on && <ArrowRight size={18} className="flip-rtl" />}
                </span>
                <span className="add-main-price">{cents(total)}</span>
              </>
            )}
          </button>
          {!on && <PayRow total={total / 100} />}
          {!on && <ShippingBox />}
        </div>
      </div>
    </div>
  );
}
