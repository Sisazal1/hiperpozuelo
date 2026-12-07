"use client";
import { Check } from "lucide-react";
import { subscriptionConfig } from "@/config/subscription";
import { RefillList, WeeksPicker, cents } from "./parts";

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
  const pct = subscriptionConfig.discountRate * 100;
  const subs = mode === "subs";
  const min = cents(subscriptionConfig.minAfterDiscount * 100);
  return (
    <fieldset className="pdp-choice">
      <legend>Cómo quieres comprarlo</legend>
      <label className="pdp-choice-card">
        <input type="radio" name="pdp-modo" value="once" checked={!subs} onChange={() => onMode("once")} aria-label={`Compra única: ${cents(once)}`} />
        <span className="pdp-choice-title">Compra única</span>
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
          aria-label={`Suscríbete y ahorra un ${pct} %: ${cents(quote.goods)} por envío en lugar de ${cents(quote.subtotal)}`}
        />
        <span className="pdp-choice-title">
          Suscríbete y ahorra un {pct} %<small>Precio normal {cents(quote.subtotal)}</small>
        </span>
        <span className="pdp-choice-price" aria-live="polite">
          <b>{cents(quote.goods)}</b>
          <small>Ahorras {cents(quote.discount)} en cada envío</small>
        </span>
      </label>
      <div className="pdp-choice-more" data-open={subs || undefined} inert={!subs}>
        <div className="pdp-choice-inner">
          <ul className="pdp-choice-perks">
            <li>
              <Check size={18} aria-hidden="true" /> {pct} % en cada envío
            </li>
            <li>
              <Check size={18} aria-hidden="true" /> Recógelo gratis en la tienda
            </li>
            <li>
              <Check size={18} aria-hidden="true" /> Salta, pausa, cambia o cancela cuando quieras
            </li>
          </ul>
          <WeeksPicker value={weeks} onChange={onWeeks} name="pdp-frecuencia" legend="Recibir cada" />
          <div className="pdp-choice-min" id={MIN_ID} aria-live="polite">
            {quote.missing > 0 ? (
              <>
                <p>
                  <strong>Te faltan {cents(quote.missing)} para suscribirte.</strong> El mínimo es {min} por envío, ya con el descuento.{" "}
                  {onExtra ? "Sube la cantidad o añade otro artículo de reposición." : "Sube las cantidades del pack o añade artículos."}
                </p>
                {onExtra && <RefillList qty={extra ?? {}} onChange={onExtra} subs only={subscriptionConfig.eligible.filter((id) => id !== productId)} />}
              </>
            ) : (
              <p className="pdp-choice-ok">
                <Check size={18} aria-hidden="true" /> Llegas al mínimo de {min} por envío.
              </p>
            )}
          </div>
        </div>
      </div>
    </fieldset>
  );
}
