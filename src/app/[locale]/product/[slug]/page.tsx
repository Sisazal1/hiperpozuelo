import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalog/products";
import ProductExperience from "./ProductExperience";
import "@/components/subscription/subscription.css";
import { reviewData } from "@/lib/server/reviews";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { alternates } from "@/i18n/seo";

type Params = { params: Promise<{ slug: string; locale: string }> };
const catalogText = async (locale: string) => {
  const t = await getTranslations({ locale, namespace: "catalog" });
  return (k: string, fb: string) => (t.has(k) ? (t.raw(k) as string) : fb);
};

// Se genera al pedirla y se renueva al publicarse o retirarse una reseña.
export const revalidate = 600;

export default async function ProductPage({ params }: Params) {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const product = getProductBySlug(slug);
  if (!product) notFound();
  const tx = await catalogText(locale);
  const reviews = await reviewData("product", product.id);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: tx(`p.${product.id}.name`, product.name_es),
    description: tx(`p.${product.id}.desc`, product.description_es),
    sku: product.id,
    ...(reviews.count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.average, reviewCount: reviews.count, bestRating: 5, worstRating: 1 } } : {}),
    offers: {
      "@type": "Offer",
      price: product.proposed_price_eur,
      priceCurrency: "EUR",
      availability: "https://schema.org/PreOrder",
    },
  };
  return (
    <div className="product-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductExperience product={product} reviews={reviews} />
    </div>
  );
}
export async function generateMetadata({ params }: Params) {
  const { slug, locale } = await params;
  const p = getProductBySlug(slug);
  if (!p) return { title: (await getTranslations({ locale, namespace: "pdp" }))("notFound") };
  const tx = await catalogText(locale);
  const { subKey } = await import("@/i18n/catalog");
  const name = tx(`p.${p.id}.name`, p.name_es);
  const description = tx(`p.${p.id}.desc`, p.description_es);
  return {
    title: `${name} · ${tx(`sub.${subKey(p.subcategory)}`, p.subcategory)}`,
    description,
    alternates: alternates(`/product/${p.slug}`, locale),
    openGraph: { title: name, description },
  };
}
export function generateStaticParams() {
  return [] as { slug: string }[];
}
