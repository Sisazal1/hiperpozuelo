import { calculateOrderTotals, type DeliveryMethod } from "@/config/commerce";
import { getProductById } from "@/lib/catalog/products";
import { getAllBundles } from "@/lib/catalog/bundles";

/** Suscripción de reposición: reglas del programa, en un solo sitio. */
export const subscriptionConfig = {
  eligible: ["HP-CLE-001", "HP-CLE-003", "HP-CLE-004", "HP-CLE-006"],
  /** Descuento decidido por el equipo (Delivery 4). */
  discountRate: 0.1,
  weeks: [4, 6, 8],
  weeksText: "4, 6 u 8",
  defaultWeeks: 4,
  /** Mínimo por ciclo, en euros y después del descuento. */
  minAfterDiscount: 15,
  /** Entregas que admite un alta nueva: solo recogida, gratis, hasta tener tarifa de mensajería firmada. */
  deliveryMethods: ["collect"] as DeliveryMethod[],
  /** Los ciclos de suscripción no suman puntos: el 10 % ya es la ventaja. */
  cyclesEarnPoints: false,
  /** Altas anteriores a esta fecha conservan sus condiciones: mínimo 5 €, envío 3,99 € (gratis desde 30 €) y puntos en cada ciclo. */
  rulesSince: "2026-12-07",
  legacy: { min: 5, fee: 3.99, freeFrom: 30 },
  /** Antelación del aviso previo a cada cobro. */
  noticeDays: 15,
  maxQuantity: 20,
} as const;

export type SubItem = { id: string; n: number };
/** Suscribibles: los consumibles de /reposicion y cualquier artículo de un pack (cada pack se puede recibir cada N semanas). */
const inPacks = new Set(getAllBundles().flatMap((b) => b.product_ids));
export const isEligible = (id: string) => (subscriptionConfig.eligible as readonly string[]).includes(id) || inPacks.has(id);

/** Entrada de cliente → artículos válidos, o null. */
export function cleanItems(input: unknown): SubItem[] | null {
  if (!Array.isArray(input)) return null;
  const out = new Map<string, number>();
  for (const raw of input) {
    const id = (raw as SubItem)?.id;
    const n = Number((raw as SubItem)?.n);
    if (typeof id !== "string" || !isEligible(id) || !Number.isInteger(n) || n < 0 || n > subscriptionConfig.maxQuantity) return null;
    if (n) out.set(id, n);
  }
  return [...out].map(([id, n]) => ({ id, n }));
}
export const cleanWeeks = (v: unknown) => ((subscriptionConfig.weeks as readonly number[]).includes(Number(v)) ? Number(v) : null);

export type Priced = { id: string; name: string; unit: number; n: number };
export const pricedItems = (items: SubItem[]): Priced[] =>
  items.map(({ id, n }) => {
    const p = getProductById(id)!;
    return { id, name: p.name_es, unit: Math.round(p.proposed_price_eur * 100), n };
  });

/** Importes en céntimos. El descuento se calcula sobre el total, no artículo a artículo. */
export function subscriptionQuote(items: Priced[], delivery: DeliveryMethod, legacy = false) {
  const subtotal = items.reduce((s, i) => s + i.unit * i.n, 0);
  const discount = Math.round(subtotal * subscriptionConfig.discountRate);
  const goods = subtotal - discount;
  const old = subscriptionConfig.legacy;
  const shipping = !goods
    ? 0
    : legacy
      ? delivery === "delivery" && goods < old.freeFrom * 100 ? Math.round(old.fee * 100) : 0
      : Math.round(calculateOrderTotals(subtotal / 100, delivery, discount / 100).shippingCost * 100);
  const min = (legacy ? old.min : subscriptionConfig.minAfterDiscount) * 100;
  return { subtotal, discount, goods, shipping, total: goods + shipping, missing: Math.max(0, min - goods) };
}
/** Condiciones de una suscripción según cuándo se dio de alta. */
export const isLegacy = (createdAt: string | Date) => new Date(createdAt).getTime() < new Date(subscriptionConfig.rulesSince).getTime();
export const minFor = (legacy: boolean) => (legacy ? subscriptionConfig.legacy.min : subscriptionConfig.minAfterDiscount);
export const discountedUnit = (cents: number) => Math.round(cents * (1 - subscriptionConfig.discountRate));
export const weeksLabel = (w: number) => `Cada ${w} semanas`;
