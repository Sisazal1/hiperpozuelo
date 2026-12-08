import { notFound } from "next/navigation";
import { getAllCategories, getCategoryBySlug } from "@/lib/catalog/categories";
import { getProductsByCategory } from "@/lib/catalog/products";
import { CatalogBrowser } from "../../shop/catalog-browser";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { alternates } from "@/i18n/seo";

type Params = { params: Promise<{ slug: string; locale: string }> };
const catText = async (locale: string) => {
  const t = await getTranslations({ locale, namespace: "catalog" });
  return (k: string, fb: string) => (t.has(k) ? (t.raw(k) as string) : fb);
};

export default async function CategoryPage({ params }: Params) {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const category = getCategoryBySlug(slug);
  if (!category) notFound();
  const tx = await catText(locale);
  return (
    <CatalogBrowser
      products={getProductsByCategory(category.id)}
      categoryId={category.id}
      title={tx(`c.${category.id}.name`, category.name_es)}
      intro={tx(`c.${category.id}.desc`, category.description_es)}
    />
  );
}
export async function generateMetadata({ params }: Params) {
  const { slug, locale } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: (await getTranslations({ locale, namespace: "shop" }))("catNotFound") };
  const tx = await catText(locale);
  return {
    title: tx(`c.${category.id}.name`, category.name_es),
    description: tx(`c.${category.id}.desc`, category.description_es),
    alternates: alternates(`/category/${slug}`, locale),
  };
}
export function generateStaticParams() {
  return getAllCategories().map((c) => ({ slug: c.slug ?? c.id }));
}
