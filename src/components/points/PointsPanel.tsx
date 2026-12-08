import { Link } from "@/i18n/routing";
import { pointsConfig } from "@/config/points";
import { useLocale, useTranslations } from "next-intl";
import { formatEuroPrice as fmt } from "@/lib/catalog/pricing";
import { formatDate } from "@/i18n/format";
import type { pointsState } from "@/lib/server/points";
import "./points.css";


export default function PointsPanel({ s }: { s: Awaited<ReturnType<typeof pointsState>> }) {
  const { points, euros } = pointsConfig.reward;
  const have = Math.max(0, s.available);
  const missing = Math.max(0, points - have);
  const t = useTranslations("ptsPanel");
  const locale = useLocale();
  const day = (iso: string | Date) => formatDate(iso, locale);
  const formatEuroPrice = (n: number) => fmt(n, locale);
  return (
    <section className="acc-block" aria-labelledby="a-pts">
      <h2 id="a-pts">{t("name")}</h2>
      <dl className="pts-balance">
        <div>
          <dt>{t("available")}</dt>
          <dd>{s.available}</dd>
        </div>
        <div>
          <dt>{t("pending")}</dt>
          <dd>{s.pending}</dd>
        </div>
      </dl>
      <p>{missing ? t("missing", { n: missing, euros: formatEuroPrice(euros) }) : t("have", { euros: formatEuroPrice(euros) })}</p>
      <span className="pts-bar" role="img" aria-label={t("bar", { n: Math.min(have, points), total: points })}>
        <b style={{ transform: `scaleX(${Math.min(1, have / points)})` }} />
      </span>
      <p>
        {s.expiresAt ? `${t("expires", { date: day(s.expiresAt) })} ` : ""}
        {s.pending > 0 ? `${t("maturity", { days: pointsConfig.maturityDays })} ` : ""}
        <Link className="text-link" href="/condiciones#puntos">
          {t("how")}
        </Link>
      </p>
      {s.history.length > 0 && (
        <details className="acc-more">
          <summary>{t("history")}</summary>
          <table className="pts-history">
            <thead>
              <tr>
                <th scope="col">{t("move")}</th>
                <th scope="col">{t("points")}</th>
              </tr>
            </thead>
            <tbody>
              {s.history.map((h, i) => (
                <tr key={i}>
                  <td>
                    {t.has(`type.${h.type}`) ? t(`type.${h.type}` as "type.earn") : h.type}
                    {h.code ? ` · ${h.code}` : ""}
                    {h.type === "adjust" ? `: ${h.reason}` : ""}
                    <small>
                      {day(h.at)}
                      {h.pending ? (h.delivered_at ? ` · ${t("availableOn", { date: day(new Date(new Date(h.delivered_at).getTime() + pointsConfig.maturityDays * 86400_000)) })}` : ` · ${t("pendingDelivery")}`) : ""}
                    </small>
                  </td>
                  <td>
                    {h.points > 0 ? "+" : "−"}
                    {Math.abs(h.points)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}
