"use client";
import { Link } from "@/i18n/routing";
import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useDate } from "@/i18n/format";
import { reviewConfig, type OwnReview, type OwnState, type PublicReview, type ReviewData, type SubjectType } from "@/config/reviews";
import { hasAccountFlag } from "@/lib/account-client";
import "./reviews.css";

/** Media con un decimal en el formato del idioma (3,5 / 3.5). */
function useAvg() {
  const locale = useLocale();
  return (v: number) => new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
}

export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  const t = useTranslations("rv");
  const avg = useAvg();
  return (
    <span className="rv-stars" role="img" aria-label={t("starsOf", { v: Number.isInteger(value) ? String(value) : avg(value) })}>
      {[1, 2, 3, 4, 5].map((k) => (
        <i key={k} aria-hidden="true">
          <Star size={size} />
          <b style={{ clipPath: `inset(0 ${100 - Math.max(0, Math.min(1, value - k + 1)) * 100}% 0 0)` }}>
            <Star size={size} fill="currentColor" />
          </b>
        </i>
      ))}
    </span>
  );
}

/** Arriba de la ficha. Sin reseñas no hay estrellas ni nota. */
export function RatingLink({ data }: { data: ReviewData }) {
  const t = useTranslations("rv");
  const avgText = useAvg();
  if (!data.enabled) return null;
  return (
    <a className="rv-link" href="#resenas">
      {data.count ? (
        <>
          <Stars value={data.average} /> <span>{avgText(data.average)}</span> <u>{t("count", { n: data.count })}</u>
        </>
      ) : (
        <u>{t("beFirst")}</u>
      )}
    </a>
  );
}

function Item({ r, children }: { r: PublicReview; children?: React.ReactNode }) {
  const t = useTranslations("rv");
  const day = useDate();
  return (
    <li className="rv-item">
      <div className="rv-item-head">
        <Stars value={r.rating} />
        <strong>{r.name}</strong>
        <span className="rv-verified">
          <BadgeCheck size={16} aria-hidden="true" /> {t("verified")}
        </span>
      </div>
      <small>
        {day(r.at)}
        {r.edited ? ` · ${t("edited")}` : ""}
      </small>
      {r.body && <p>{r.body}</p>}
      {r.reply && (
        <div className="rv-reply">
          <strong>{t("reply")}</strong>
          <p>{r.reply}</p>
        </div>
      )}
      {children}
    </li>
  );
}

async function send(body: object): Promise<string> {
  try {
    const r = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json();
    return d.error ?? "";
  } catch {
    return "offline";
  }
}

function ReviewForm({ type, id, name, editing, onDone, onCancel }: { type: SubjectType; id: string; name: string; editing?: OwnReview; onDone: (msg: string) => void; onCancel?: () => void }) {
  const [rating, setRating] = useState(editing?.rating ?? 0);
  const [text, setText] = useState(editing?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = useTranslations("rv");
  const ta = useTranslations("acc");
  const locale = useLocale();
  return (
    <form
      className="rv-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const publicName = new FormData(e.currentTarget).get("name");
        if (!rating) {
          setError(t("pickStars"));
          return;
        }
        setBusy(true);
        setError("");
        const err = await send({ action: editing ? "edit" : "create", review: editing?.id, type, id, rating, text, name: publicName });
        setBusy(false);
        if (err) setError(err === "offline" ? ta("err.offline") : locale === "es" ? err : ta("err.generic"));
        else onDone(editing ? t("updated") : t("saved"));
      }}
    >
      <fieldset className="rv-rate">
        <legend>{t("yourRating")}</legend>
        <div>
          {[1, 2, 3, 4, 5].map((k) => (
            <label key={k} data-on={k <= rating || undefined}>
              <input type="radio" name="rating" value={k} checked={rating === k} onChange={() => setRating(k)} />
              <Star size={28} fill={k <= rating ? "currentColor" : "none"} aria-hidden="true" />
              <span className="sr-only">{t("stars", { n: k })}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="rv-field">
        <label htmlFor="rv-text">{t("yourText")}</label>
        <textarea id="rv-text" rows={4} maxLength={reviewConfig.maxText} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="rv-count" />
        <small id="rv-count">
          {t("chars", { n: text.length, max: reviewConfig.maxText })}
        </small>
      </div>
      <div className="rv-field">
        <label htmlFor="rv-name">{t("publicName")}</label>
        <input id="rv-name" name="name" defaultValue={editing?.name ?? name} maxLength={40} required minLength={2} autoComplete="off" />
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="rv-actions">
        <button className="btn rv-submit" disabled={busy} aria-busy={busy}>
          {busy ? ta("busy") : editing ? t("saveChanges") : t("publish")}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            {t("keep")}
          </button>
        )}
      </div>
    </form>
  );
}

export default function Reviews({ type, id, data }: { type: SubjectType; id: string; data: ReviewData }) {
  const [own, setOwn] = useState<OwnState | null>(null);
  const [sort, setSort] = useState("recent");
  const [edit, setEdit] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const t = useTranslations("rv");
  const ta = useTranslations("acc");
  const locale = useLocale();
  const avgText = useAvg();
  const day = useDate();
  const load = useCallback(() => {
    fetch(`/api/reviews?type=${type}&id=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setOwn)
      .catch(() => {});
  }, [type, id]);
  useEffect(() => {
    if (data.enabled && hasAccountFlag()) load();
  }, [data.enabled, load]);
  if (!data.enabled) return null;
  const mine = own?.mine ?? [];
  const mineIds = new Set(mine.map((m) => m.id));
  const list = data.list.filter((r) => !mineIds.has(r.id));
  if (sort === "high") list.sort((a, b) => b.rating - a.rating);
  if (sort === "low") list.sort((a, b) => a.rating - b.rating);
  const done = (m: string) => {
    setMsg(m === "offline" ? ta("err.offline") : m);
    setEdit(null);
    load();
  };
  return (
    <section className="pdp-section rv" id="resenas" aria-labelledby="resenas-t">
      <div className="rv-side">
        <h2 id="resenas-t">{t("title")}</h2>
        {data.count > 0 ? (
          <>
            <p className="rv-average">
              <b>{avgText(data.average)}</b>
              <span>
                <Stars value={data.average} size={22} />
                {t("count", { n: data.count })}
              </span>
            </p>
            <ul className="rv-dist">
              {[5, 4, 3, 2, 1].map((k) => (
                <li key={k}>
                  <span>{t("stars", { n: k })}</span>
                  <i aria-hidden="true">
                    <b style={{ transform: `scaleX(${data.dist[k - 1] / data.count})` }} />
                  </i>
                  <span>{data.dist[k - 1]}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>{t("none")}</p>
        )}
        <p className="rv-how">
          {t("how")} <Link href="/condiciones#resenas">{t("howLink")}</Link>
        </p>
      </div>
      <div className="rv-main">
        <div role="status" aria-live="polite">
          {msg && <p className="rv-msg">{msg}</p>}
        </div>
        {own?.canReview && edit === null && (
          <>
            <p>
              {t("canReview", { code: own.canReview.code, date: day(own.canReview.until, false) })}
            </p>
            <ReviewForm type={type} id={id} name={own.name} onDone={done} />
          </>
        )}
        {!own?.signedIn && (
          <p className="rv-hint">
            {t.rich("hint", { days: reviewConfig.days, a: (c) => <Link href="/account">{c}</Link> })}
          </p>
        )}
        {(mine.length > 0 || list.length > 0) && (
          <>
            {list.length > 1 && (
              <div className="rv-sort">
                <label htmlFor="rv-sort">{t("sort")}</label>
                <select id="rv-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="recent">{t("recent")}</option>
                  <option value="high">{t("high")}</option>
                  <option value="low">{t("low")}</option>
                </select>
              </div>
            )}
            <ul className="rv-list">
              {mine.map((r) =>
                edit === r.id ? (
                  <li key={r.id} className="rv-item">
                    <ReviewForm type={type} id={id} name={own!.name} editing={r} onDone={done} onCancel={() => setEdit(null)} />
                  </li>
                ) : (
                  <Item key={r.id} r={r}>
                    {r.status === "removed" && <p className="rv-own">{t("removed", { reason: r.reason ?? "" })}</p>}
                    <div className="rv-actions">
                      {r.status === "published" && (
                        <button type="button" className="rv-text-btn" onClick={() => setEdit(r.id)}>
                          {t("editMine")}
                        </button>
                      )}
                      <button
                        type="button"
                        className="rv-text-btn"
                        onClick={async () => {
                          if (!window.confirm(t("confirmDelete"))) return;
                          const err = await send({ action: "delete", review: r.id });
                          done(err ? (err === "offline" || locale === "es" ? err : ta("err.generic")) : t("deleted"));
                        }}
                      >
                        {t("delete")}
                      </button>
                    </div>
                  </Item>
                ),
              )}
              {list.map((r) => (
                <Item key={r.id} r={r} />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
