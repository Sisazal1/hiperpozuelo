"use client";
import { Link } from "@/i18n/routing";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { localizePath, type Locale } from "@/i18n/locales";
import { useLocale } from "next-intl";

/** Los errores del servidor llegan en español: se traducen por su texto exacto. */
const ERR: Record<string, string> = {"La contraseña debe tener al menos 10 caracteres.": "pwLen", "Usa una contraseña distinta de tu email.": "pwEmail", "Demasiados intentos. Espera 15 minutos.": "tooMany", "Entra en tu cuenta para continuar.": "signInFirst", "Revisa el email.": "email", "Acepta las condiciones para crear la cuenta.": "terms", "No hemos podido crear la cuenta con esos datos. Si ya tienes una, entra con tu contraseña.": "noCreate", "Este pedido no se puede vincular.": "noLink", "Email o contraseña incorrectos.": "badLogin", "La contraseña actual no es correcta.": "badCurrent", "Ya hay una cuenta con ese email. Entra con tu contraseña.": "exists", "No encontramos ese pedido. Revisa el código y el email o teléfono con el que compraste.": "notFound", "Este pedido no se puede añadir a tu cuenta.": "noAdd", "Escribe un teléfono español de 9 cifras.": "phone", "Escribe calle, número y piso.": "line", "De momento repartimos en Pozuelo de Alarcón y Aravaca.": "area", "Puedes guardar hasta 5 direcciones.": "max5", "La contraseña no es correcta.": "badPw", "Las cuentas no están disponibles ahora mismo.": "down", "Petición no válida.": "generic", "No existe.": "generic", "No se ha podido completar. Vuelve a intentarlo.": "generic", "No hay conexión. Vuelve a intentarlo.": "offline"};
import { accountPost, afterLogin, hasAccountFlag, setAccountFlag } from "@/lib/account-client";

/** Formulario de cuenta: un solo envío a la vez, error junto al botón y recarga al guardar. */
export function AccForm({
  action,
  submit,
  children,
  tone = "primary",
  extra,
  onDone,
  confirm,
}: {
  action: string;
  submit: string;
  children?: ReactNode;
  tone?: "primary" | "secondary" | "ink";
  extra?: Record<string, unknown>;
  onDone?: () => void | Promise<void>;
  confirm?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = useTranslations("acc");
  return (
    <form
      className="acc-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || (confirm && !window.confirm(confirm))) return;
        const f = new FormData(e.currentTarget);
        const body: Record<string, unknown> = { ...extra };
        for (const el of Array.from(e.currentTarget.elements) as HTMLInputElement[])
          if (el.name) body[el.name] = el.type === "checkbox" ? el.checked : (f.get(el.name) ?? "");
        setBusy(true);
        setError("");
        const r = await accountPost(action, body);
        if (r.error) {
          setError(ERR[r.error] ? t(`err.${ERR[r.error]}` as "err.generic") : t("err.generic"));
          setBusy(false);
          return;
        }
        await (onDone ? onDone() : location.reload());
      }}
    >
      {children}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button className={`btn btn-${tone}`} disabled={busy} aria-busy={busy}>
        {busy ? t("busy") : submit}
      </button>
    </form>
  );
}

function useAcc() {
  const t = useTranslations("acc");
  const locale = useLocale() as Locale;
  const go = (p: string) => location.assign(localizePath(p, locale));
  return { t, go, pw: { ...PASSWORD, hint: t("pwHint") } };
}

export function Field({ name, label, hint, ...props }: { name: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `acc-${name}`;
  return (
    <div className="acc-field">
      <label htmlFor={props.id ?? id}>{label}</label>
      <input id={id} name={name} aria-describedby={hint ? `${props.id ?? id}-h` : undefined} {...props} />
      {hint && <small id={`${props.id ?? id}-h`}>{hint}</small>}
    </div>
  );
}

const PASSWORD = { type: "password", minLength: 10, maxLength: 128, required: true, autoComplete: "new-password" } as const;

export function Consents({ prefix = "" }: { prefix?: string }) {
  const t = useTranslations("acc");
  return (
    <>
      <label className="acc-check">
        <input type="checkbox" name="terms" required id={`${prefix}terms`} />
        <span>{t("terms")}</span>
      </label>
      <p className="acc-legal">
        <Link href="/condiciones">{t("conditions")}</Link> · <Link href="/privacidad">{t("privacy")}</Link>
      </p>
      <label className="acc-check">
        <input type="checkbox" name="marketing" id={`${prefix}marketing`} />
        <span>{t("marketingOpt")}</span>
      </label>
    </>
  );
}

export function SignIn({ google }: { google: boolean }) {
  const { t, go } = useAcc();
  const enter = async () => {
    await afterLogin();
    go("/account");
  };
  return (
    <>
      <AccForm action="login" submit={t("signIn")} tone="ink" onDone={enter}>
        <Field name="email" label={t("email")} type="email" autoComplete="username" required />
        <Field name="password" label={t("password")} type="password" autoComplete="current-password" required maxLength={128} />
      </AccForm>
      {google && (
        <a className="btn btn-secondary" href="/api/google/start">
          {t("google")}
        </a>
      )}
    </>
  );
}

export function SignUp() {
  const { t, go, pw } = useAcc();
  const enter = async () => {
    await afterLogin();
    go("/account");
  };
  return (
    <AccForm action="register" submit={t("signUp")} tone="secondary" onDone={enter}>
      <Field name="email" id="alta-email" label={t("email")} type="email" autoComplete="email" required />
      <Field name="password" id="alta-password" label={t("password")} {...pw} />
      <Consents prefix="alta-" />
    </AccForm>
  );
}

/** Después de comprar como invitado: solo pide contraseña y vincula ese pedido. */
export function ClaimOrder({ token, email, points = 0 }: { token: string; email?: string | null; points?: number }) {
  const { t, go, pw } = useAcc();
  const enter = async () => {
    await afterLogin();
    go("/account");
  };
  return (
    <section className="acc-claim" aria-labelledby="claim-t">
      <div>
        <h2 id="claim-t">{t("claimTitle")}</h2>
        <p>
          {email ? `${email}. ` : ""}{points ? t.rich("claimTextPts", { n: points, b: (c) => <strong>{c}</strong> }) : t("claimText")}
        </p>
        <p>
          {t("haveAccount")} <Link href={`/account?pedido=${token}`}>{t("signInAdd")}</Link>
        </p>
      </div>
      <AccForm action="claim" submit={t("signUp")} tone="secondary" extra={{ token }} onDone={enter}>
        <Field name="password" id="claim-password" label={t("password")} {...pw} />
        <Consents prefix="claim-" />
      </AccForm>
    </section>
  );
}

export function LinkToken({ token }: { token: string }) {
  const t = useTranslations("acc");
  return (
    <AccForm action="link-token" submit={t("addToAccount")} tone="secondary" extra={{ token }} />
  );
}

export function LinkOrder() {
  const t = useTranslations("acc");
  return (
    <AccForm action="link" submit={t("addOrder")} tone="secondary">
      <Field name="code" label={t("orderCode")} placeholder="HP-XXXXXX" autoComplete="off" required />
      <Field name="contact" label={t("orderContact")} autoComplete="off" required />
    </AccForm>
  );
}

function useLeave() {
  const { t, go } = useAcc();
  return { t, leave: async () => { setAccountFlag(false); go("/account"); } };
}
export function SignOut() {
  const { t, leave } = useLeave();
  return <AccForm action="logout" submit={t("signOut")} tone="secondary" onDone={leave} />;
}
export function SignOutAll() {
  const { t, leave } = useLeave();
  return <AccForm action="logout-all" submit={t("signOutAll")} tone="secondary" onDone={leave} />;
}

export function Profile({ name, phone, marketing }: { name: string | null; phone: string | null; marketing: boolean }) {
  const t = useTranslations("acc");
  return (
    <AccForm action="profile" submit={t("saveData")} tone="secondary">
      <Field name="name" label={t("name")} defaultValue={name ?? ""} autoComplete="name" maxLength={80} />
      <Field name="phone" label={t("phone")} defaultValue={phone ?? ""} type="tel" inputMode="tel" autoComplete="tel" />
      <label className="acc-check">
        <input type="checkbox" name="marketing" defaultChecked={marketing} />
        <span>{t("marketing")}</span>
      </label>
    </AccForm>
  );
}

export function Password({ has }: { has: boolean }) {
  const { t, pw } = useAcc();
  return (
    <AccForm action="password" submit={t("changePw")} tone="secondary">
      {has && <Field name="current" label={t("currentPw")} type="password" autoComplete="current-password" required maxLength={128} />}
      <Field name="next" label={t("newPw")} {...pw} hint={t("newPwHint")} />
    </AccForm>
  );
}

export function NewAddress() {
  const t = useTranslations("acc");
  return (
    <AccForm action="address-add" submit={t("saveAddress")} tone="secondary">
      <Field name="postalCode" label={t("postalCode")} inputMode="numeric" autoComplete="postal-code" required maxLength={5} />
      <Field name="line" label={t("line")} autoComplete="street-address" required />
      <Field name="note" label={t("note")} />
    </AccForm>
  );
}
export function RemoveAddress({ id, label }: { id: number; label: string }) {
  const [busy, setBusy] = useState(false);
  const t = useTranslations("acc");
  return (
    <button
      type="button"
      className="acc-link"
      disabled={busy}
      aria-label={t("removeLabel", { label })}
      onClick={async () => {
        setBusy(true);
        await accountPost("address-remove", { id });
        location.reload();
      }}
    >
      {t("remove")}
    </button>
  );
}

export function DeleteAccount({ has }: { has: boolean }) {
  const { t, go } = useAcc();
  return (
    <AccForm
      action="delete"
      submit={t("deleteMine")}
      tone="secondary"
      confirm={t("deleteConfirm")}
      onDone={async () => {
        setAccountFlag(false);
        go("/account?eliminada=1");
      }}
    >
      {has && <Field name="password" id="del-password" label={t("yourPw")} type="password" autoComplete="current-password" required maxLength={128} />}
    </AccForm>
  );
}

/** Al llegar con sesión (también desde Google): marca el navegador y une favoritos una vez. */
export function AccountSync() {
  useEffect(() => {
    if (!hasAccountFlag()) void afterLogin();
  }, []);
  return null;
}
