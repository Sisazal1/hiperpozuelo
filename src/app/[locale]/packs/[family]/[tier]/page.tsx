import "@/components/subscription/subscription.css";
import { notFound } from "next/navigation";
import PackDetail from "@/components/packs/PackDetail";
import { families } from "@/lib/catalog/families";
import { calculateBundleTotal, getAllBundles } from "@/lib/catalog/bundles";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { alternates } from "@/i18n/seo";
import { reviewData } from "@/lib/server/reviews";

export const revalidate = 600;

type Params = { params: Promise<{ family: string; tier: string; locale: string }> };

export default async function PackDetailPage({ params }: Params) {
  const { family, tier, locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations("catalog");
  const bundle = getAllBundles().find((b) => b.category_id === family && b.tier === tier);
  if (!bundle) notFound();
  const reviews = await reviewData("bundle", bundle.id);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: tc.has(`b.${bundle.id}.name`) ? (tc.raw(`b.${bundle.id}.name`) as string) : bundle.name_es,
    description: tc.has(`b.${bundle.id}.desc`) ? (tc.raw(`b.${bundle.id}.desc`) as string) : bundle.description_es,
    sku: bundle.id,
    ...(reviews.count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.average, reviewCount: reviews.count, bestRating: 5, worstRating: 1 } } : {}),
    offers: { "@type": "Offer", price: calculateBundleTotal(bundle), priceCurrency: "EUR", availability: "https://schema.org/PreOrder" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PackDetail key={bundle.id} familyId={family} bundle={bundle} reviews={reviews} />
    </>
  );
}

export async function generateMetadata({ params }: Params) {
  const { family, tier, locale } = await params;
  const t = await getTranslations({ locale, namespace: "packs" });
  const tc = await getTranslations({ locale, namespace: "catalog" });
  const tx = (k: string, fb: string) => (tc.has(k) ? (tc.raw(k) as string) : fb);
  const f = families.find((x) => x.id === family);
  const b = getAllBundles().find((x) => x.category_id === family && x.tier === tier);
  if (!f || !b) return { title: t("notFound") };
  return {
    title: tx(`b.${b.id}.name`, b.name_es),
    description: `${tx(`fam.${f.id}.intro`, f.intro)} ${t("items", { count: b.product_ids.length })}. ${tx(`b.${b.id}.desc`, b.description_es)}`,
    alternates: alternates(`/packs/${family}/${tier}`, locale),
  };
}

export function generateStaticParams() {
  return [] as { family: string; tier: string }[];
}
