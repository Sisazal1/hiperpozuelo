"use client";
import { useRouter } from "@/i18n/routing";
import { useState } from "react";
import { useTranslations } from "next-intl";

export default function OrderLookupPage() {
  const router = useRouter();
  const t = useTranslations("lookup");
  const [code, setCode] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, contact }),
      });
      const d = await r.json();
      if (r.ok) router.push(`/pedido/${d.token}`);
      else
        setError(
          r.status === 429 ? t("tooMany") : r.status === 404 ? t("notFound") : t("down"),
        );
    } catch {
      setError(t("offline"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="commerce-page order-lookup">
      <div className="commerce-container">
        <span className="eyebrow">{t("eyebrow")}</span>
        <h1>{t("title")}</h1>
        <p>{t("text")}</p>
        <form className="lookup-form" onSubmit={submit}>
          <div className="co-field">
            <label htmlFor="lk-code">{t("code")}</label>
            <input id="lk-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="HP-" required autoComplete="off" spellCheck={false} />
          </div>
          <div className="co-field">
            <label htmlFor="lk-contact">{t("contact")}</label>
            <input id="lk-contact" value={contact} onChange={(e) => setContact(e.target.value)} required autoComplete="email" />
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? t("busy") : t("submit")}
          </button>
        </form>
      </div>
    </div>
  );
}
