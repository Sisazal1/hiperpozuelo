"use client";
import { Link } from "@/i18n/routing";
import { Heart, ShoppingBag, X } from "lucide-react";
import { useStore } from "@/state/store";
import { useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice } from "@/i18n/format";
import ProductVisual from "@/components/catalog/ProductVisual";

export default function Favorites() {
  const t = useTranslations("favorites");
  const ct = useCatalogT();
  const formatEuroPrice = usePrice();
  const { favoriteProducts, toggleFavorite, addProduct, hydrated } = useStore();
  return (
    <div className="commerce-page">
      <div className="commerce-container">
        <div className="commerce-heading" data-reveal>
          <div>
            <span className="eyebrow">{t("eyebrow")}</span>
            <h1>{t("title")}</h1>
          </div>
          {favoriteProducts.length > 0 && <span className="dev-pill">{t("saved", { count: favoriteProducts.length })}</span>}
        </div>
        {!hydrated ? (
          <div className="skeleton-block" style={{ height: 280 }} aria-hidden="true" />
        ) : favoriteProducts.length ? (
          <ul className="favorites-grid" data-reveal-stagger>
            {favoriteProducts.map((item) => (
              <li className="favorite-card" key={item.id} data-reveal>
                <Link href={`/product/${item.slug}`} className="favorite-media" tabIndex={-1} aria-hidden="true">
                  <ProductVisual categoryId={item.category_id} subcategory={item.subcategory} image={item.image} name={ct.name(item)} />
                </Link>
                <button className="favorite-remove" onClick={() => toggleFavorite(item.id)} aria-label={t("remove", { name: ct.name(item) })}>
                  <X size={16} />
                </button>
                <div className="favorite-body">
                  <span className="product-category">{ct.sub(item.subcategory)}</span>
                  <h2>
                    <Link href={`/product/${item.slug}`}>{ct.name(item)}</Link>
                  </h2>
                  <strong className="price">{formatEuroPrice(item.proposed_price_eur)}</strong>
                  <button className="btn btn-primary btn-block" onClick={() => addProduct(item.id)}>
                    <ShoppingBag size={16} aria-hidden="true" /> {t("add")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-commerce" data-reveal>
            <span className="empty-bag" aria-hidden="true">
              <Heart size={32} strokeWidth={1.4} />
            </span>
            <h2>{t("emptyTitle")}</h2>
            <p>{t("emptyText")}</p>
            <Link href="/shop" className="btn btn-primary">
              {t("explore")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
