"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

// Función de desistimiento en dos pasos (art. 11 bis Directiva 2011/83/UE): botón + confirmación.
export default function WithdrawButton({ token, code }: { token: string; code: string }) {
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const t = useTranslations("withdraw");
  const locale = useLocale();
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  if (!open)
    return (
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
        {t("open")}
      </button>
    );
  return (
    <form
      className="withdraw-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          const r = await fetch(`/api/orders/${token}/withdraw`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ contact }),
          });
          const d = await r.json();
          if (!r.ok) setError(locale === "es" && d.error ? d.error : t("failed"));
          else location.reload();
        } catch {
          setError(t("offline"));
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>
        {t.rich("text", { code, b: (c) => <strong>{c}</strong> })}
      </p>
      <label htmlFor="withdraw-contact">{t("contact")}</label>
      <input ref={input} id="withdraw-contact" value={contact} onChange={(e) => setContact(e.target.value)} required autoComplete="email" aria-invalid={Boolean(error)} />
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="withdraw-actions">
        <button className="btn btn-primary" disabled={busy}>
          {t("confirm")}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
          {t("keep")}
        </button>
      </div>
    </form>
  );
}
