import type { Metadata, Viewport } from "next";
import "../globals.css";
import "../experience.css";
import "../pdp.css";
import "@/components/i18n/i18n.css";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { isRtl, ogLocale, type Locale } from "@/i18n/locales";
import { alternates } from "@/i18n/seo";
import { fontClasses } from "../fonts";
import { StoreProvider } from "@/state/store";
import GlobalNavbar from "@/components/navigation/GlobalNavbar";
import SiteFooter from "@/components/site/SiteFooter";
import CartDrawer from "@/components/cart/CartDrawer";
import CookieBanner from "@/components/site/CookieBanner";
import WelcomeScratch from "@/components/marketing/WelcomeScratch";
import AnnouncementTicker from "@/components/site/AnnouncementTicker";
import IntroSplash from "@/components/motion/IntroSplash";
import LocaleSuggest from "@/components/i18n/LocaleSuggest";
import { commerceConfig } from "@/config/commerce";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import RouteProgress from "@/components/motion/RouteProgress";
import Toaster from "@/components/motion/Toaster";
import VisitCounter from "@/components/site/VisitCounter";
import ScrollReveal from "@/components/motion/ScrollReveal";

// Espacios de mensajes que solo usan componentes de servidor: no viajan al navegador.
const SERVER_ONLY = new Set(["meta", "home", "account", "orderPage", "subPage", "subConfirm", "ptsPanel"]);

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: t("title"), template: "%s · Hiper Pozuelo" },
    description: t("description", { free: formatEuroPrice(commerceConfig.freeShippingThreshold, locale) }),
    icons: { icon: "/brand/hiper-pozuelo-logo-transparent.png" },
    alternates: alternates("/", locale),
    openGraph: { type: "website", locale: ogLocale[locale as Locale] ?? "es_ES", siteName: "Hiper Pozuelo", images: ["/ai/hero-home-16x9-1600.webp"] },
  };
}

export const viewport: Viewport = { themeColor: "#faf7f2" };

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [messages, t] = await Promise.all([getMessages(), getTranslations("common")]);
  return (
    <html lang={locale} dir={isRtl(locale) ? "rtl" : "ltr"}>
      <body className={fontClasses(locale)}>
        <NextIntlClientProvider locale={locale} messages={Object.fromEntries(Object.entries(messages).filter(([k]) => !SERVER_ONLY.has(k)))}>
          <a className="skip-link" href="#main-content">
            {t("skip")}
          </a>
          <IntroSplash />
          <StoreProvider>
            <RouteProgress />
            <ScrollReveal />
            <LocaleSuggest />
            <AnnouncementTicker />
            <GlobalNavbar />
            <main id="main-content" tabIndex={-1}>
              {children}
            </main>
            <SiteFooter />
            <CartDrawer />
            <CookieBanner />
            <WelcomeScratch />
            <VisitCounter />
            <Toaster />
          </StoreProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
