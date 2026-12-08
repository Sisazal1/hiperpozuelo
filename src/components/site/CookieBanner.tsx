"use client";
import { Link } from "@/i18n/routing";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
export default function CookieBanner() {
  const t = useTranslations("cookies");
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(localStorage.getItem("hp-cookies-ack") !== "1");
  }, []);
  if (!visible) return null;
  return (
    <aside className="cookie-banner" role="region" aria-label={t("label")}>
      <p>{t("text")}</p>
      <Link href="/cookies">{t("more")}</Link>
      <button
        onClick={() => {
          localStorage.setItem("hp-cookies-ack", "1");
          setVisible(false);
        }}
      >
        {t("ok")}
      </button>
    </aside>
  );
}
