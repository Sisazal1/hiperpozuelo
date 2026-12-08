import { getAllProducts } from "@/lib/catalog/products";
import { CatalogBrowser } from "./catalog-browser";
import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function ShopPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("shop");
  return <CatalogBrowser products={getAllProducts()} title={t("title")} intro={t("intro")} />;
}
