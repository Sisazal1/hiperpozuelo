"use client";
import { Link } from "@/i18n/routing";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDate, usePrice } from "@/i18n/format";
import { readLocalOrders, type LocalOrder } from "@/lib/orders";

/** Pedidos hechos como invitado desde este navegador. */
export default function LocalOrders() {
  const [orders, setOrders] = useState<LocalOrder[] | null>(null);
  const t = useTranslations("local");
  const date = useDate();
  const price = usePrice();
  useEffect(() => setOrders(readLocalOrders()), []);
  if (orders === null) return <div className="skeleton-block" style={{ height: 96 }} aria-hidden="true" />;
  if (!orders.length)
    return (
      <p className="account-empty">
        {t("empty")}{" "}
        <Link href="/packs">
          {t("start")} <ArrowRight size={14} className="flip-rtl" />
        </Link>
      </p>
    );
  return (
    <ul className="local-orders">
      {orders.map((o) => (
        <li key={o.id}>
          <span>
            <strong>{date(o.createdAt)}</strong>
            <small>
              {t("items", { n: o.items })} · {o.delivery === "collect" ? t("collect") : t("ship")} · {o.code ?? `ref. ${o.id.slice(-8)}`}
            </small>
          </span>
          <b>{price(o.amount)}</b>
          {o.token && (
            <Link href={`/pedido/${o.token}`} className="btn btn-secondary">
              {t("status")}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
