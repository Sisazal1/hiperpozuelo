import { Link } from "@/i18n/routing";
import { ordersEnabled } from "@/config/commerce";
import { siteConfig } from "@/config/site";
import { getTranslations, setRequestLocale } from "next-intl/server";
export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("contact");
  return (
    <div className="commerce-page info-page">
      <div className="commerce-container">
        <span className="eyebrow">{t("eyebrow")}</span>
        <h1>{t("title")}</h1>
        {siteConfig.contact ? <p>{siteConfig.contact}</p> : null}
        {siteConfig.address ? <p>{siteConfig.address}</p> : null}
        {ordersEnabled ? (
          <>
            <p>{t("order")}</p>
            <Link href="/pedido" className="btn btn-secondary">
              {t("track")}
            </Link>{" "}
          </>
        ) : (
          <p>{t("help")}</p>
        )}
        <Link href="/faq" className="btn btn-primary">
          {t("faq")}
        </Link>
      </div>
    </div>
  );
}
