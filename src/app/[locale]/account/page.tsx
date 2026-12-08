import { Link } from "@/i18n/routing";
import QRCode from "qrcode";
import { PackageSearch } from "lucide-react";
import { ordersEnabled } from "@/config/commerce";
import { dbAvailable } from "@/lib/server/db";
import { addresses, currentCustomer, customerOrders, favoriteIds, type Customer } from "@/lib/server/customers";
import { customerSubscriptions } from "@/lib/server/subscriptions";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { formatDate, paymentKey } from "@/i18n/format";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import { getBundleById } from "@/lib/catalog/bundles";
import { pendingReviews } from "@/lib/server/reviews";
import { pointsState } from "@/lib/server/points";
import PointsPanel from "@/components/points/PointsPanel";
import { googleEnabled } from "@/lib/server/google";
import { getProductById } from "@/lib/catalog/products";
import { courierById } from "@/lib/orders/status";
import LocalOrders from "@/components/account/LocalOrders";
import { AccountSync, DeleteAccount, LinkOrder, LinkToken, NewAddress, Password, Profile, RemoveAddress, SignIn, SignOut, SignOutAll, SignUp } from "@/components/account/forms";
import "./account.css";

export const dynamic = "force-dynamic";
type Params = { pedido?: string; google?: string; eliminada?: string };

export default async function AccountPage({ searchParams, params }: { searchParams: Promise<Params>; params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const p = await searchParams;
  const on = ordersEnabled && dbAvailable();
  const customer = on ? await currentCustomer() : null;
  const pending = typeof p.pedido === "string" && /^[\w-]{20,40}$/.test(p.pedido) ? p.pedido : null;
  return <div className="acc">{customer ? <Home c={customer} pending={pending} /> : <Guest on={on} p={p} />}</div>;
}

function Guest({ on, p }: { on: boolean; p: Params }) {
  const t = useTranslations("account");
  return (
    <>
      <header className="acc-head">
        <h1>{t("guestTitle")}</h1>
        <p>{t("guestText")}</p>
        {p.eliminada && (
          <p className="acc-note" role="status">
            {t("deleted")}
          </p>
        )}
        {p.google && (
          <p className="field-error" role="alert">
            {p.google === "existe" ? t("googleExists") : t("googleFailed")}
          </p>
        )}
      </header>
      {on && (
        <div className="acc-cols">
          <section aria-labelledby="a-in">
            <h2 id="a-in">{t("signIn")}</h2>
            <SignIn google={googleEnabled()} />
          </section>
          <section aria-labelledby="a-up">
            <h2 id="a-up">{t("signUp")}</h2>
            <SignUp />
          </section>
        </div>
      )}
      <section className="acc-block" aria-labelledby="a-loc">
        <div className="acc-block-head">
          <h2 id="a-loc">{t("localOrders")}</h2>
          {on && (
            <Link className="text-link" href="/pedido">
              <PackageSearch size={18} aria-hidden="true" /> {t("trackNoAccount")}
            </Link>
          )}
        </div>
        <LocalOrders />
      </section>
    </>
  );
}

async function Home({ c, pending }: { c: Customer; pending: string | null }) {
  const [orders, addr, favs, subs, toReview, points] = await Promise.all([customerOrders(c.id), addresses(c.id), favoriteIds(c.id), customerSubscriptions(c.id), pendingReviews(c.id), pointsState(c.id)]);
  const qrs = new Map<string, string>();
  for (const o of orders)
    if (o.delivery === "collect" && ["received", "preparing", "ready"].includes(o.status)) qrs.set(o.id, await QRCode.toString(o.code, { type: "svg", margin: 0, errorCorrectionLevel: "M" }));
  const [t, to, tc, locale] = await Promise.all([getTranslations("account"), getTranslations("order"), getTranslations("catalog"), getLocale()]);
  const day = (iso: string) => formatDate(iso, locale);
  const euros = (c: number) => formatEuroPrice((c || 0) / 100, locale);
  const tx = (k: string, fb: string) => (tc.has(k) ? (tc.raw(k) as string) : fb);
  const reviewName = (type: string, id: string, fb: string) =>
    type === "product" ? tx(`p.${id}.name`, fb) : getBundleById(id) ? tx(`b.${id}.name`, fb) : fb;
  return (
    <>
      <AccountSync />
      <header className="acc-head acc-head-row">
        <div>
          <h1>{c.name ? t("hello", { name: c.name.split(" ")[0] }) : t("yourAccount")}</h1>
          <p>{c.email}</p>
        </div>
        <SignOut />
      </header>

      {pending && (
        <section className="acc-block" aria-labelledby="a-pend">
          <h2 id="a-pend">{t("pendingTitle")}</h2>
          <p>{t("pendingText")}</p>
          <LinkToken token={pending} />
        </section>
      )}

      <section className="acc-block" aria-labelledby="a-ord">
        <h2 id="a-ord">{t("orders")}</h2>
        {orders.length ? (
          <ul className="acc-orders">
            {orders.map((o) => {
              const courier = courierById(o.courier);
              return (
                <li key={o.id}>
                  <div>
                    <strong>
                      {o.code} · {to(`status.${o.status}` as "status.received")}
                    </strong>
                    <p>
                      {day(o.created_at)} · {euros(o.total)} · {to(paymentKey(o.payment_status, o.payment_mode) as "paid")}
                    </p>
                    {o.tracking_number && (
                      <p>
                        {courier?.name} <span className="mono">{o.tracking_number}</span>
                      </p>
                    )}
                    <Link className="text-link" href={`/pedido/${o.token}`}>
                      {t("seeTracking")}
                    </Link>
                  </div>
                  {qrs.has(o.id) && (
                    <figure className="order-qr">
                      <div dangerouslySetInnerHTML={{ __html: qrs.get(o.id)! }} role="img" aria-label={t("qrLabel", { code: o.code })} />
                      <figcaption>{t("qrCaption")}</figcaption>
                    </figure>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="acc-empty">
            {t("noOrders")} <Link href="/packs">{t("seePacks")}</Link>
          </p>
        )}
        <details className="acc-more">
          <summary>{t("linkTitle")}</summary>
          <p>{t("linkText")}</p>
          <LinkOrder />
        </details>
      </section>

      <PointsPanel s={points} />

      {subs.length > 0 && (
        <section className="acc-block" aria-labelledby="a-sub">
          <h2 id="a-sub">{t("subs")}</h2>
          <ul className="acc-orders">
            {subs.map((s) => (
              <li key={s.id}>
                <div>
                  <strong>
                    {t("subLine", { weeks: s.weeks })} · {to(`sub.${s.status}` as "sub.active")}
                  </strong>
                  {s.status === "active" && s.next_cycle_at && <p>{t("nextCharge", { date: day(s.next_cycle_at) })}</p>}
                </div>
                <Link className="text-link" href={`/suscripcion/${s.token}`}>
                  {t("manage")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {toReview.length > 0 && (
        <section className="acc-block" aria-labelledby="a-res">
          <h2 id="a-res">{t("pendingReviews")}</h2>
          <ul className="acc-orders">
            {toReview.map((r) => (
              <li key={r.type + r.id}>
                <div>
                  <strong>{reviewName(r.type, r.id, r.name)}</strong>
                  <p>{t("reviewUntil", { date: formatDate(r.until, locale, false) })}</p>
                </div>
                <Link className="text-link" href={r.href}>
                  {t("review")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="acc-block" aria-labelledby="a-fav">
        <h2 id="a-fav">{t("favorites")}</h2>
        {favs.length ? (
          <ul className="acc-favs">
            {favs.map((id) => {
              const prod = getProductById(id);
              return prod ? (
                <li key={id}>
                  <Link href={`/product/${prod.slug}`}>{tx(`p.${prod.id}.name`, prod.name_es)}</Link>
                </li>
              ) : null;
            })}
          </ul>
        ) : (
          <p className="acc-empty">{t("favEmpty")}</p>
        )}
      </section>

      <div className="acc-cols">
        <section aria-labelledby="a-dir">
          <h2 id="a-dir">{t("addresses")}</h2>
          {addr.length > 0 && (
            <ul className="acc-addr">
              {addr.map((a) => (
                <li key={a.id}>
                  <span>
                    {a.line}, {a.postal_code} {a.city}
                    {a.note && <small>{a.note}</small>}
                  </span>
                  <RemoveAddress id={a.id} label={a.line} />
                </li>
              ))}
            </ul>
          )}
          <NewAddress />
        </section>
        <section aria-labelledby="a-dat">
          <h2 id="a-dat">{t("yourData")}</h2>
          <Profile name={c.name} phone={c.phone} marketing={c.marketing} />
        </section>
        <section aria-labelledby="a-seg">
          <h2 id="a-seg">{t("security")}</h2>
          <Password has={c.has_password} />
          <SignOutAll />
        </section>
        <section aria-labelledby="a-priv">
          <h2 id="a-priv">{t("privacy")}</h2>
          <p>
            <a className="text-link" href="/api/account/export" download>
              {t("download")}
            </a>
          </p>
          <details className="acc-more">
            <summary>{t("deleteTitle")}</summary>
            <p>{t("deleteText")}</p>
            <DeleteAccount has={c.has_password} />
          </details>
        </section>
      </div>
    </>
  );
}
