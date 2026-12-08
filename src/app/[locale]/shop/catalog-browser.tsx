"use client";
import { Link } from "@/i18n/routing";
import { useEffect, useMemo, useState } from "react";
import { Check, Heart, Search, ShoppingBag, X } from "lucide-react";
import { getAllCategories } from "@/lib/catalog/categories";
import { searchProducts } from "@/lib/catalog/products";
import { useLocale, useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice } from "@/i18n/format";
import { useStore } from "@/state/store";
import type { Product } from "@/types/catalog";
import ProductVisual from "@/components/catalog/ProductVisual";
import { useAddedFeedback } from "@/components/motion/hooks";

export function CatalogBrowser({
  products,
  title,
  intro,
  categoryId,
}: {
  products: Product[];
  title: string;
  intro: string;
  categoryId?: string;
}) {
  const t = useTranslations("shop");
  const ct = useCatalogT();
  const locale = useLocale();
  const { addProduct, favorites, toggleFavorite } = useStore();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("default");
  const [category, setCategory] = useState(categoryId ?? "");
  const [sub, setSub] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQ(params.get("q") || "");
    setSort(params.get("sort") || "default");
  }, []);
  useEffect(() => {
    setPage(1);
    const params = new URLSearchParams(window.location.search);
    q ? params.set("q", q) : params.delete("q");
    sort !== "default" ? params.set("sort", sort) : params.delete("sort");
    const next = `${window.location.pathname}${params.size ? `?${params}` : ""}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", next);
  }, [q, sort, category, sub]);
  const filtered = useMemo(() => {
    let list = q
      ? searchProducts(q, ct.name).filter((product) => products.some((item) => item.id === product.id))
      : products;
    if (category) list = list.filter((product) => product.category_id === category);
    if (sub) list = list.filter((product) => product.subcategory === sub);
    return [...list].sort((a, b) =>
      sort === "asc"
        ? a.proposed_price_eur - b.proposed_price_eur
        : sort === "desc"
          ? b.proposed_price_eur - a.proposed_price_eur
          : sort === "alpha"
            ? ct.name(a).localeCompare(ct.name(b), locale)
            : 0,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, sort, category, sub, products, locale]);
  const subs = [
    ...new Set(
      products
        .filter((product) => !category || product.category_id === category)
        .map((product) => product.subcategory),
    ),
  ];
  const clearFilters = () => {
    setQ("");
    setCategory(categoryId ?? "");
    setSub("");
    setSort("default");
    setPage(1);
  };
  const pageSize = 16;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  return (
    <div className="catalog-page">
      <div className="catalog-container">
        <span className="eyebrow" data-reveal>
          {categoryId ? t("category") : t("all")}
        </span>
        <h1 data-reveal>{title}</h1>
        <p data-reveal>{intro}</p>
        <nav className="catalog-categories" aria-label={t("categories")}>
          {getAllCategories().map((cat) => (
            <Link className={category === cat.id ? "active" : ""} key={cat.id} href={`/category/${cat.id}`}>
              {ct.cat(cat)}
            </Link>
          ))}
        </nav>
        <div className="catalog-toolbar">
          <label className="catalog-search">
            <Search size={17} aria-hidden="true" />
            <input
              value={q}
              onChange={(event) => {
                setQ(event.target.value);
                setPage(1);
              }}
              placeholder={t("search")}
              aria-label={t("search")}
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label={t("clearSearch")}>
                <X size={15} />
              </button>
            )}
          </label>
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            aria-label={t("filterCat")}
          >
            <option value="">{t("allCats")}</option>
            {getAllCategories().map((cat) => (
              <option key={cat.id} value={cat.id}>
                {ct.cat(cat)}
              </option>
            ))}
          </select>
          {subs.length > 1 && (
            <select
              value={sub}
              onChange={(event) => {
                setSub(event.target.value);
                setPage(1);
              }}
              aria-label={t("filterSub")}
            >
              <option value="">{t("sub")}</option>
              {subs.map((item) => (
                <option key={item} value={item}>
                  {ct.sub(item)}
                </option>
              ))}
            </select>
          )}
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            aria-label={t("sortLabel")}
          >
            <option value="default">{t("sortDefault")}</option>
            <option value="asc">{t("sortAsc")}</option>
            <option value="desc">{t("sortDesc")}</option>
            <option value="alpha">{t("sortAlpha")}</option>
          </select>
        </div>
        <div className="catalog-result-count" aria-live="polite">
          {t("results", { count: filtered.length })}
        </div>
        {filtered.length ? (
          <>
            <div className="catalog-grid" key={`${page}-${category}-${sub}-${sort}-${q}`} data-reveal-stagger>
              {visible.map((product) => (
                <CatalogCard
                  key={product.id}
                  product={product}
                  favorite={favorites.includes(product.id)}
                  onFavorite={toggleFavorite}
                  onAdd={addProduct}
                />
              ))}
            </div>
            {pageCount > 1 && (
              <nav className="catalog-pagination" aria-label={t("pagination")}>
                <button
                  disabled={page === 1}
                  onClick={() => {
                    setPage(page - 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  {t("prev")}
                </button>
                <span>
                  {t("page", { page, total: pageCount })}
                </span>
                <button
                  disabled={page === pageCount}
                  onClick={() => {
                    setPage(page + 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  {t("next")}
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="empty-commerce">
            <h2>{t("emptyTitle")}</h2>
            <p>{t("emptyText")}</p>
            <button className="btn btn-primary" onClick={clearFilters}>
              {t("clear")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
export function CatalogCard({
  product,
  favorite = false,
  onFavorite,
  onAdd,
}: {
  product: Product;
  favorite?: boolean;
  onFavorite?: (id: string) => void;
  onAdd?: (id: string) => void;
}) {
  const [added, flash] = useAddedFeedback();
  const t = useTranslations("shop");
  const ct = useCatalogT();
  const formatEuroPrice = usePrice();
  const name = ct.name(product);
  return (
    <article className="catalog-card" data-reveal>
      <Link href={`/product/${product.slug}`} className="catalog-card-link">
        <div className="catalog-image">
          <ProductVisual categoryId={product.category_id} subcategory={product.subcategory} image={product.image} name={name} />
        </div>
        <div className="catalog-card-info">
          <span className="product-category">{ct.sub(product.subcategory)}</span>
          <h2>{name}</h2>
          <strong className="price">{formatEuroPrice(product.proposed_price_eur)}</strong>
        </div>
      </Link>
      {onFavorite && (
        <button
          className={`favorite-button ${favorite ? "is-saved" : ""}`}
          onClick={() => onFavorite(product.id)}
          aria-pressed={favorite}
          aria-label={favorite ? t("unfav", { name }) : t("fav", { name })}
        >
          <Heart size={18} fill={favorite ? "currentColor" : "none"} />
        </button>
      )}
      {onAdd && (
        <button
          className={`add-button ${added ? "is-added" : ""}`}
          onClick={() => {
            onAdd(product.id);
            flash();
          }}
          aria-label={added ? t("addedNamed", { name }) : t("addNamed", { name })}
        >
          {added ? <Check size={15} /> : <ShoppingBag size={15} />} {added ? t("added") : t("add")}
        </button>
      )}
    </article>
  );
}
