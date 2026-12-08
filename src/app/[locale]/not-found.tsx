import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className="not-found-page">
      <span className="eyebrow">Hiper Pozuelo</span>
      <h1>{t("title")}</h1>
      <p>{t("text")}</p>
      <Link className="btn btn-primary" href="/">
        {t("home")}
      </Link>
    </div>
  );
}
