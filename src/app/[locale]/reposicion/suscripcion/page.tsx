import type { Metadata } from "next";
import { Link, redirect } from "@/i18n/routing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import SubscribeForm from "@/components/subscription/SubscribeForm";
import { subscriptionsEnabled } from "@/lib/server/subscriptions";
import "@/components/subscription/subscription.css";
import "../../account/account.css";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "subConfirm" });
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function SubscribePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!subscriptionsEnabled()) redirect({ href: "/reposicion", locale });
  const t = await getTranslations("subConfirm");
  return (
    <div className="checkout-page">
      <header className="checkout-header">
        <span>
          <ShieldCheck size={16} aria-hidden="true" /> {t("secure")}
        </span>
        <Link href="/reposicion">{t("back")}</Link>
      </header>
      <SubscribeForm />
    </div>
  );
}
