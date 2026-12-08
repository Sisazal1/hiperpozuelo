import { Link } from "@/i18n/routing";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { useFaq } from "@/lib/faq";
import FaqList from "@/components/faq/FaqList";

export default function FAQPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale(use(params).locale);
  return <FaqView />;
}

function FaqView() {
  const t = useTranslations("faq");
  const FAQ = useFaq();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <div className="commerce-page info-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="commerce-container faq-container">
        <span className="eyebrow" data-reveal>
          {t("eyebrow")}
        </span>
        <h1 data-reveal>{t("title")}</h1>
        <div className="hp-home-faq" data-reveal-stagger>
          <FaqList firstOpen reveal />
        </div>
        <Link href="/packs" className="btn btn-primary" style={{ marginTop: 32 }}>
          {t("cta")} <ArrowRight size={17} className="flip-rtl" />
        </Link>
      </div>
    </div>
  );
}
