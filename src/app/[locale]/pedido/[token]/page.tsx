import type { Metadata } from "next";
import { Link } from "@/i18n/routing";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Check, PackageCheck } from "lucide-react";
import { dbAvailable } from "@/lib/server/db";
import { canWithdraw, getOrderByToken, withdrawalDeadline } from "@/lib/server/orders";
import { STEPS, courierById, type Delivery } from "@/lib/orders/status";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { formatDate, paymentKey } from "@/i18n/format";
import { intlLocale, type Locale } from "@/i18n/locales";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import { currentCustomer } from "@/lib/server/customers";
import { ClaimOrder, LinkToken } from "@/components/account/forms";
import "../../account/account.css";
import WithdrawButton from "@/components/orders/WithdrawButton";
import { pointsConfig, pointsFor } from "@/config/points";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "orderPage" });
  return { title: t("title"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string; locale: string }>;
  searchParams: Promise<{ nuevo?: string }>;
}) {
  const { token, locale } = await params;
  setRequestLocale(locale);
  const [t, to, tc] = await Promise.all([getTranslations("orderPage"), getTranslations("order"), getTranslations("catalog")]);
  const il = intlLocale[locale as Locale] ?? locale;
  const when = (iso: string) => new Date(iso).toLocaleString(il, { timeZone: "Europe/Madrid", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const euros = (c: number) => formatEuroPrice((c || 0) / 100, locale);
  const statusLabel = (s: string) => to(`status.${s}` as "status.received");
  const stepCopy = (s: string) => (s === "received" ? t("stepReceived") : statusLabel(s));
  const tx = (k: string, fb: string) => (tc.has(k) ? (tc.raw(k) as string) : fb);
  const itemName = (row: Record<string, unknown>) => {
    const [kind, ref, name] = [String(row.kind), String(row.ref), String(row.name)];
    return kind === "product" ? tx(`p.${ref}.name`, name) : kind === "custom_bundle" ? t("customPack") : locale === "es" ? name : tx(`b.${ref}.name`, name);
  };
  // El historial se guarda en español; en otro idioma se cuenta por su tipo.
  const histLabel = (row: Record<string, unknown>) => {
    const e = { type: String(row.type), label: String(row.label) };
    if (locale === "es") return e.label;
    if (to.has(`status.${e.type}`)) return e.type === "received" ? t("stepReceived") : statusLabel(e.type);
    if (e.type === "courier") return e.label.replace(/^Transporte:/, `${t("courier")}:`).replace(", seguimiento", ` ·`);
    return t.has(`hist.${e.type}`) ? t(`hist.${e.type}` as "hist.created") : e.label;
  };
  if (!dbAvailable() || !/^[\w-]{20,40}$/.test(token)) notFound();
  const data = await getOrderByToken(token);
  if (!data || ["awaiting_payment", "abandoned"].includes(data.order.status)) notFound();
  const { order: o, items, payments, events } = data;
  const customer = await currentCustomer();
  const isNew = (await searchParams).nuevo === "1";
  const delivery = o.delivery as Delivery;
  const steps = STEPS[delivery];
  const at = steps.indexOf(o.status);
  const closed = o.status === "cancelled" || o.status === "returned";
  const courier = courierById(o.courier);
  const track = courier?.track && o.tracking_number ? courier.track(o.tracking_number) : null;
  const qr = delivery === "collect" && !closed && o.status !== "delivered" ? await QRCode.toString(o.code, { type: "svg", margin: 0, errorCorrectionLevel: "M" }) : null;
  const deadline = withdrawalDeadline(o);
  const charge = payments.find((p) => p.kind === "charge" && p.status !== "rejected");

  return (
    <div className="commerce-page order-page">
      <div className="commerce-container">
        {isNew && (
          <p className="order-new" role="status">
            <PackageCheck size={18} aria-hidden="true" /> {t("confirmed")}
          </p>
        )}
        <header className="order-head">
          <div>
            <span className="eyebrow">{t("eyebrow", { code: o.code })}</span>
            <h1>{closed ? statusLabel(o.status) : stepCopy(o.status)}</h1>
            <p>
              {euros(o.total)} · {to(paymentKey(o.payment_status, o.payment_mode) as "paid")}
            </p>
          </div>
          {qr && (
            <figure className="order-qr">
              <div dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label={t("qrLabel", { code: o.code })} />
              <figcaption>{t("qrCaption")}</figcaption>
            </figure>
          )}
        </header>

        {!closed && (
          <ol className="order-track" aria-label={t("trackLabel")} style={{ ["--n" as string]: steps.length }}>
            {steps.map((s, i) => (
              <li key={s} data-state={i < at || o.status === "delivered" ? "done" : i === at ? "current" : "next"} aria-current={i === at ? "step" : undefined}>
                <span className="order-dot" aria-hidden="true">
                  {(i < at || o.status === "delivered") && <Check size={14} />}
                </span>
                {stepCopy(s)}
              </li>
            ))}
          </ol>
        )}

        <div className="order-grid">
          <section className="order-box" aria-labelledby="o-det">
            <h2 id="o-det">{t("detail")}</h2>
            <ul className="order-lines">
              {items.map((i) => (
                <li key={i.id}>
                  <span>
                    {i.quantity} × {itemName(i)}
                  </span>
                  <strong>{euros(i.unit * i.quantity)}</strong>
                </li>
              ))}
              {o.discount > 0 && (
                <li>
                  <span>{t("discount", { code: o.discount_code ?? "" })}</span>
                  <strong>−{euros(o.discount)}</strong>
                </li>
              )}
              <li>
                <span>{delivery === "delivery" ? t("shipping") : t("pickup")}</span>
                <strong>{o.shipping ? euros(o.shipping) : t("free")}</strong>
              </li>
              {o.surcharge > 0 && (
                <li>
                  <span>{t("codLine")}</span>
                  <strong>{euros(o.surcharge)}</strong>
                </li>
              )}
              <li className="order-sum">
                <span>{t("total")}</span>
                <strong>{euros(o.total)}</strong>
              </li>
            </ul>
            <dl className="order-facts">
              <div>
                <dt>{t("delivery")}</dt>
                <dd>{delivery === "delivery" ? (o.city ? t("shipTo", { city: o.city }) : t("shipHome")) : t("pickupStore")}</dd>
              </div>
              <div>
                <dt>{t("payment")}</dt>
                <dd>{t(`mode.${o.payment_mode}` as "mode.online")}</dd>
              </div>
              {charge?.reference && (
                <div>
                  <dt>{t("payRef")}</dt>
                  <dd className="mono">{charge.reference}</dd>
                </div>
              )}
              {courier && (
                <div>
                  <dt>{t("courier")}</dt>
                  <dd>{courier.name}</dd>
                </div>
              )}
              {o.tracking_number && (
                <div>
                  <dt>{t("trackNo")}</dt>
                  <dd className="mono">
                    {o.tracking_number}
                    {track && (
                      <>
                        {" "}
                        <a href={track} target="_blank" rel="noopener noreferrer">
                          {t("seeOn", { name: courier!.name })}
                        </a>
                      </>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="order-box" aria-labelledby="o-his">
            <h2 id="o-his">{t("history")}</h2>
            <ol className="order-history">
              {events
                .filter((e) => e.public)
                .map((e) => (
                  <li key={e.id}>
                    <strong>{histLabel(e)}</strong>
                    <time dateTime={e.at}>{when(e.at)}</time>
                  </li>
                ))}
            </ol>
          </section>
        </div>

        <section className="order-box order-withdraw" aria-labelledby="o-des">
          <h2 id="o-des">{t("returns")}</h2>
          {o.withdrawal_at ? (
            <>
              <p>{t.rich("withdrawn", { ref: o.withdrawal_ref ?? "", date: when(o.withdrawal_at), b: (c) => <strong className="mono">{c}</strong> })}</p>
              <p className="order-hint">{t("keepProof")}</p>
            </>
          ) : canWithdraw(o) ? (
            <>
              <p>
                {deadline ? t("withdrawUntil", { date: formatDate(deadline, locale, false) }) : t("withdraw14")}
              </p>
              <WithdrawButton token={token} code={o.code} />
            </>
          ) : (
            <p>
              {t("noWithdraw")} <Link href="/envios-y-devoluciones">{t("seeTerms")}</Link>
            </p>
          )}
        </section>
        {!o.customer_id && o.channel === "web" && (customer ? <LinkToken token={token} /> : isNew && o.email ? <ClaimOrder token={token} points={Date.now() - new Date(o.created_at).getTime() < pointsConfig.linkDays * 86400_000 ? pointsFor(o.subtotal - o.discount) : 0} /> : null)}
      </div>
    </div>
  );
}
