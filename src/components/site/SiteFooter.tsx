import { Link } from "@/i18n/routing";
import { ordersEnabled } from "@/config/commerce";
import { siteConfig } from "@/config/site";
import { useTranslations } from "next-intl";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";

export default function SiteFooter() {
  const t = useTranslations("footer");
  return (
    <footer className="site-footer">
      <div>
        <strong>Hiper Pozuelo</strong>
        <span>{t("tagline")}</span>
        {siteConfig.contact && <a href={`mailto:${siteConfig.contact}`}>{siteConfig.contact}</a>}
        <LanguageSwitcher variant="footer" />
      </div>
      <div>
        <strong>{t("help")}</strong>
        <Link href="/shop">{t("explore")}</Link>
        <Link href="/packs">{t("packs")}</Link>
        <Link href="/build-pack">{t("build")}</Link>
        <Link href="/reposicion">{t("refill")}</Link>
        {ordersEnabled && <Link href="/pedido">{t("track")}</Link>}
        <Link href="/faq">{t("faq")}</Link>
        <Link href="/contacto">{t("contact")}</Link>
        <Link href="/envios-y-devoluciones">{t("shipping")}</Link>
        <Link href="/pago-seguro">{t("secure")}</Link>
      </div>
      <div>
        <strong>{t("legal")}</strong>
        <Link href="/aviso-legal">{t("notice")}</Link>
        <Link href="/privacidad">{t("privacy")}</Link>
        <Link href="/cookies">{t("cookies")}</Link>
        <Link href="/condiciones">{t("terms")}</Link>
      </div>
    </footer>
  );
}
