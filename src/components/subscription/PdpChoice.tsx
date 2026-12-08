"use client";
import { Check } from "lucide-react";
import { subscriptionConfig } from "@/config/subscription";
import { RefillList, WeeksPicker } from "./parts";
import { useTranslations } from "next-intl";
import { useCents } from "@/i18n/format";

export type Mode = "once" | "subs";
/** id del aviso de mínimo: el CTA desactivado lo cita con aria-describedby. */
export const MIN_ID = "pdp-choice-min";
type Quote = { subtotal: number; discount: number; goods: number; missing: number };

/**
 * Selector de compra de la ficha (estructura tipo Huel): compra única o suscripción, dentro de la caja de compra.
 * Radios nativos: las flechas del teclado cambian de opción. Importes en céntimos.
 */
export default function PdpChoice({
  mode,
  onMode,
  once,
  quote,
  weeks,
  onWeeks,
  productId,
  extra,
  onExtra,
}: {
  mode: Mode;
  onMode: (m: Mode) => void;
  once: number;
  quote: Quote;
  weeks: number;
  onWeeks: (w: number) => void;
  /** Ficha de producto: lista de otros consumibles para llegar al mínimo. En un pack se suben sus cantidades. */
  productId?: string;
  extra?: Record<string, number>;
  onExtra?: (q: Record<string, number>) => void;
}) {
  const t = useTranslations("subs");
  const cents = useCents();
  const pct = subscriptionConfig.discountRate * 100;
  const subs = mode === "subs";
  const min = cents(subscriptionConfig.minAfterDiscount * 100);
  return (
    <fieldset className="pdp-choice">
      <legend>{t("how")}</legend>
      <label className="pdp-choice-card">
        <input type="radio" name="pdp-modo" value="once" checked={!subs} onChange={() => onMode("once")} aria-label={t("onceLabel", { price: cents(once) })} />
        <span className="pdp-choice-title">{t("once")}</span>
        <span className="pdp-choice-price">
          <b>{cents(once)}</b>
        </span>
      </label>
      <label className="pdp-choice-card">
        <input
          type="radio"
          name="pdp-modo"
          value="subs"
          checked={subs}
          onChange={() => onMode("subs")}
          aria-label={t("subsLabel", { pct, price: cents(quote.goods), was: cents(quote.subtotal) })}
        />
        <span className="pdp-choice-title">
          {t("subsTitle", { pct })}<small>{t("normal", { price: cents(quote.subtotal) })}</small>
        </span>
        <span className="pdp-choice-price" aria-live="polite">
          <b>{cents(quote.goods)}</b>
          <small>{t("save", { amount: cents(quote.discount) })}</small>
        </span>
      </label>
      <div className="pdp-choice-more" data-open={subs || undefined} inert={!subs}>
        <div className="pdp-choice-inner">
          <ul className="pdp-choice-perks">
            <li>
              <Check size={18} aria-hidden="true" /> {t("perk1", { pct })}
            </li>
            <li>
              <Check size={18} aria-hidden="true" /> {t("perk2")}
            </li>
            <li>
              <Check size={18} aria-hidden="true" /> {t("perk3")}
            </li>
          </ul>
          <WeeksPicker value={weeks} onChange={onWeeks} name="pdp-frecuencia" legend={t("receiveEvery")} />
          <div className="pdp-choice-min" id={MIN_ID} aria-live="polite">
            {quote.missing > 0 ? (
              <>
                <p>
                  <strong>{t("short", { amount: cents(quote.missing) })}</strong> {t("minIs", { min })}{" "}
                  {onExtra ? t("raiseProduct") : t("raisePack")}
                </p>
                {onExtra && <RefillList qty={extra ?? {}} onChange={onExtra} subs only={subscriptionConfig.eligible.filter((id) => id !== productId)} />}
              </>
            ) : (
              <p className="pdp-choice-ok">
                <Check size={18} aria-hidden="true" /> {t("minOk", { min })}
              </p>
            )}
          </div>
        </div>
      </div>
    </fieldset>
  );
}
