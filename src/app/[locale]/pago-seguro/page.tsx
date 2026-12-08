import type { Metadata } from "next";
import { Link } from "@/i18n/routing";
import OnlineMarks from "./OnlineMarks";
import { ordersEnabled, paymentRules } from "@/config/commerce";
import { formatEuroPrice as fmt } from "@/lib/catalog/pricing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/i18n/seo";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => pageMeta(params, "pago_seguro", "/pago-seguro");

export default async function SafePaymentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("safe");
  const formatEuroPrice = (n: number) => fmt(n, locale);
  return (
    <div className="commerce-page info-page">
      <div className="commerce-container">
        <span className="eyebrow">{t("eyebrow")}</span>
        <h1>{t("title")}</h1>

        <h2>{t("howPay")}</h2>
        <dl className="info-list">
          <div>
            <dt>{t("online")}</dt>
            <dd>
              <OnlineMarks />
            </dd>
          </div>
          {ordersEnabled && (
            <>
              <div>
                <dt>{t("atPickup")}</dt>
                <dd>{t("atPickupText")}</dd>
              </div>
              <div>
                <dt>{t("cod")}</dt>
                <dd>
                  {t("codText", { max: formatEuroPrice(paymentRules.codMax) })}
                  {paymentRules.codSurcharge > 0 ? ` ${t("codSurcharge", { amount: formatEuroPrice(paymentRules.codSurcharge) })}` : ""}
                </dd>
              </div>
            </>
          )}
        </dl>

        <h2>{t("cardTitle")}</h2>
        <p>{t("cardText")}</p>

        <h2>{t("scaTitle")}</h2>
        <p>{t("scaText", { min: formatEuroPrice(paymentRules.force3dsFrom) })}</p>

        <h2>{t("failTitle")}</h2>
        <p>
          {t("failText")}
          {ordersEnabled ? ` ${t("failCheck")}` : ""}
        </p>
        {ordersEnabled && (
          <Link href="/pedido" className="btn btn-secondary">
            {t("seeOrder")}
          </Link>
        )}

        <h2>{t("oddTitle")}</h2>
        <p>
          {t("oddFraud")} {ordersEnabled ? `${t("oddStop")} ` : ""}{t("oddNever")}
        </p>

        <h2>{t("unknownTitle")}</h2>
        <ol>
          <li>{t("unknown1")}</li>
          <li>{t("unknown2")}</li>
          <li>{t("unknown3")}</li>
        </ol>

        <h2>{t("refundsTitle")}</h2>
        <p>
          {ordersEnabled ? t("refundsLogged") : t("refunds")} <Link href="/envios-y-devoluciones">{t("howReturn")}</Link>
        </p>
      </div>
    </div>
  );
}
