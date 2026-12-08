import type { Metadata } from "next";
import { Link } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { query } from "@/lib/server/db";
import { currentCustomer } from "@/lib/server/customers";
import { getSubscription, subItems, subscriptionOrders, subscriptionsEnabled, syncSession } from "@/lib/server/subscriptions";
import { stripeClient } from "@/lib/server/stripe";
import { isLegacy, subscriptionQuote } from "@/config/subscription";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { formatDate } from "@/i18n/format";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import Manage from "@/components/subscription/Manage";
import "@/components/subscription/subscription.css";
import "../../account/account.css";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "subPage" });
  return { title: t("title"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

const DONE = ["skip", "pause", "resume", "change", "cancel", "link"];

export default async function SubscriptionPage({ params, searchParams }: { params: Promise<{ token: string; locale: string }>; searchParams: Promise<{ session_id?: string; hecho?: string }> }) {
  const { token, locale } = await params;
  setRequestLocale(locale);
  const [t, to, ts, tc] = await Promise.all([getTranslations("subPage"), getTranslations("order"), getTranslations("subs"), getTranslations("catalog")]);
  const day = (iso: string) => formatDate(iso, locale);
  const euros = (c: number) => formatEuroPrice((c || 0) / 100, locale);
  const p = await searchParams;
  if (!subscriptionsEnabled() || !/^[\w-]{20,40}$/.test(token)) notFound();
  // Vuelta de Stripe: confirma sin esperar al webhook. Solo con la sesión de esta suscripción.
  if (p.session_id) {
    const [pending] = await query("select stripe_session_id from subscriptions where token=$1 and status='pending'", [token]);
    if (pending?.stripe_session_id === p.session_id) {
      const session = await stripeClient()!.checkout.sessions.retrieve(p.session_id!).catch(() => null);
      if (session?.status === "complete") await syncSession(session).catch((e) => console.error("subscription sync", (e as Error).message));
    }
  }
  const s = await getSubscription(token);
  if (!s) notFound();
  const [items, orders, customer] = await Promise.all([subItems(s.id), subscriptionOrders(s.id), currentCustomer()]);
  const quote = subscriptionQuote(items, s.delivery, isLegacy(s.created_at));
  return (
    <div className="acc sub-page">
      <header className="acc-head">
        <h1>{t("title")}</h1>
        {p.session_id && (
          <p className="acc-note" role="status">
            {t("confirmed")}
          </p>
        )}
        {p.hecho && DONE.includes(p.hecho) && (
          <p className="acc-note" role="status">
            {t(`done.${p.hecho}` as "done.skip")}
          </p>
        )}
        {s.status === "past_due" && (
          <p className="field-error" role="alert">
            {t("pastDue")}
          </p>
        )}
      </header>
      <div className="acc-cols">
        <section aria-labelledby="s-res">
          <h2 id="s-res">{to(`sub.${s.status}` as "sub.active")}</h2>
          <dl className="refill-terms">
            <div>
              <dt>{t("perCycle")}</dt>
              <dd>{euros(quote.total)}</dd>
            </div>
            <div>
              <dt>{ts("frequency")}</dt>
              <dd>{ts("weeksN", { weeks: s.weeks })}</dd>
            </div>
            {s.next_cycle_at && s.status === "active" && (
              <div>
                <dt>{t("nextCharge")}</dt>
                <dd>{day(s.next_cycle_at)}</dd>
              </div>
            )}
            <div>
              <dt>{t("delivery")}</dt>
              <dd>{s.delivery === "collect" ? t("collectFree") : `${s.address}, ${s.postal_code} ${s.city}`}</dd>
            </div>
          </dl>
          <ul className="refill-lines">
            {items.map((i) => (
              <li key={i.id}>
                <span>
                  {i.n} × {tc.has(`p.${i.id}.name`) ? (tc.raw(`p.${i.id}.name`) as string) : i.name}
                </span>
                <b>{euros(i.unit * i.n)}</b>
              </li>
            ))}
            <li>
              <span>{t("discount")}</span>
              <b>-{euros(quote.discount)}</b>
            </li>
            {quote.shipping > 0 && (
              <li>
                <span>{t("shipping")}</span>
                <b>{euros(quote.shipping)}</b>
              </li>
            )}
          </ul>
        </section>
        <Manage token={token} status={s.status} items={items.map(({ id, n }) => ({ id, n }))} weeks={s.weeks} delivery={s.delivery} legacy={isLegacy(s.created_at)} canLink={Boolean(customer && !s.customer_id)} />
      </div>
      <section className="acc-block" aria-labelledby="s-ped">
        <h2 id="s-ped">{t("orders")}</h2>
        {orders.length ? (
          <ul className="acc-orders">
            {orders.map((o) => (
              <li key={o.code}>
                <div>
                  <strong>
                    {o.code} · {to(`status.${o.status}` as "status.received")}
                  </strong>
                  <p>
                    {day(o.created_at)} · {euros(o.total)}
                  </p>
                </div>
                <Link className="text-link" href={`/pedido/${o.token}`}>
                  {t("tracking")}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>{t("firstOrder")}</p>
        )}
      </section>
    </div>
  );
}
