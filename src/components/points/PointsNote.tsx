import { Link } from "@/i18n/routing";
import { Coins } from "lucide-react";
import { ordersEnabled } from "@/config/commerce";
import { pointsFor } from "@/config/points";
import { useTranslations } from "next-intl";
import "./points.css";

/** «Con esta compra sumas N puntos». Con 0 puntos no dice nada. */
export default function PointsNote({ goodsCents }: { goodsCents: number }) {
  const t = useTranslations("points");
  const n = pointsFor(goodsCents);
  if (!ordersEnabled || !n) return null;
  return (
    <p className="pts-note">
      <Coins size={18} aria-hidden="true" />
      <span>
        {t.rich("note", { n, b: (c) => <strong>{c}</strong> })} <Link href="/condiciones#puntos">{t("name")}</Link>
      </span>
    </p>
  );
}
