"use client";
import { Link, useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { useCatalogT } from "@/i18n/catalog";
import { usePrice } from "@/i18n/format";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Minus, Plus, Search, ShoppingBag, Truck } from "lucide-react";
import { getAllProducts } from "@/lib/catalog/products";
import { getAllCategories } from "@/lib/catalog/categories";
import { useStore } from "@/state/store";
import ProductVisual from "@/components/catalog/ProductVisual";
import { calculateOrderTotals, commerceConfig, shippingProgress } from "@/config/commerce";

export default function BuildPackPage() {
  const t = useTranslations("builder");
  const ct = useCatalogT();
  const formatEuroPrice = usePrice();
  const router = useRouter();
  const steps = [t("step1"), t("step2"), t("step3")];
  const products = getAllProducts().filter((p) => p.pack_eligible);
  const categories = getAllCategories();
  const { addCustomBundle, updateCustomBundle, cart } = useStore();
  const [category, setCategory] = useState(categories[0]?.id ?? "");
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("edit");
    const line = cart.find((x) => x.lineId === id && x.type === "custom_bundle");
    const saved = localStorage.getItem("hp-build-pack-draft");
    if (line && line.type === "custom_bundle") {
      setEditingId(line.lineId);
      setSelected(line.quantities);
      if (line.categoryId) setCategory(line.categoryId);
    } else if (saved) {
      try {
        const draft = JSON.parse(saved);
        setSelected(draft.selected || {});
        setCategory(draft.category || category);
        setStep(draft.step || 1);
      } catch {
        localStorage.removeItem("hp-build-pack-draft");
      }
    }
  }, [cart]);
  useEffect(() => {
    localStorage.setItem("hp-build-pack-draft", JSON.stringify({ selected, category, step }));
  }, [selected, category, step]);
  const visible = useMemo(
    () =>
      products.filter(
        (p) =>
          (!category || p.category_id === category) &&
          (!filter || p.subcategory === filter) &&
          (!query || `${ct.name(p)} ${ct.sub(p.subcategory)} ${p.name_es}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products, category, filter, query],
  );
  const subcategories = [
    ...new Set(products.filter((p) => !category || p.category_id === category).map((p) => p.subcategory)),
  ];
  const total = Object.entries(selected).reduce(
    (sum, [id, quantity]) => sum + (products.find((p) => p.id === id)?.proposed_price_eur ?? 0) * quantity,
    0,
  );
  const itemCount = Object.values(selected).reduce((sum, quantity) => sum + quantity, 0);
  const totals = calculateOrderTotals(total, "delivery");
  const change = (id: string, delta: number) =>
    setSelected((current) => {
      const quantity = Math.max(0, (current[id] ?? 0) + delta);
      const next = { ...current };
      if (quantity) next[id] = quantity;
      else delete next[id];
      return next;
    });
  const save = () => {
    if (!itemCount) {
      setStep(2);
      return;
    }
    const ids = Object.keys(selected);
    if (editingId) updateCustomBundle(editingId, ids, selected, category);
    else addCustomBundle(ids, selected, category);
    localStorage.removeItem("hp-build-pack-draft");
    window.setTimeout(() => router.push("/cart"), 100);
  };
  return (
    <div className="builder-page">
      <header className="builder-header">
        <Link href="/shop" className="back-link">
          <ArrowLeft size={17} className="flip-rtl" /> {t("back")}
        </Link>
        <span className="eyebrow">{t("eyebrow")}</span>
        <h1>{editingId ? t("editTitle") : t("title")}</h1>
        <p>{t("lede")}</p>
        <nav className="builder-steps" aria-label={t("progress")}>
          {steps.map((label, index) => (
            <button
              key={label}
              className={step === index + 1 ? "active" : step > index + 1 ? "complete" : ""}
              onClick={() => index + 1 <= step && setStep(index + 1)}
            >
              <span>{step > index + 1 ? <Check size={16} /> : index + 1}</span>
              {label}
            </button>
          ))}
        </nav>
      </header>
      <div className="builder-layout">
        <section className="builder-selection">
          {step === 1 && (
            <div className="builder-step-panel">
              <h2>{t("whichRoom")}</h2>
              <div className="builder-category-grid">
                {categories.slice(0, 9).map((item) => (
                  <button
                    key={item.id}
                    className={category === item.id ? "selected" : ""}
                    onClick={() => {
                      setCategory(item.id);
                      setStep(2);
                    }}
                  >
                    {ct.cat(item)}
                    <small>{t("products", { n: products.filter((p) => p.category_id === item.id).length })}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
          {step >= 2 && (
            <>
              <div className="builder-toolbar">
                <div className="builder-search">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("searchPh")}
                    aria-label={t("searchLabel")}
                  />
                </div>
                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  aria-label={t("filter")}
                >
                  <option value="">{t("all")}</option>
                  {subcategories.map((item) => (
                    <option key={item} value={item}>{ct.sub(item)}</option>
                  ))}
                </select>
              </div>
              <p className="builder-helper">{t("helper")}</p>
              <div className="builder-products">
                {visible.map((product) => (
                  <article
                    className={`builder-product ${selected[product.id] ? "chosen" : ""}`}
                    key={product.id}
                  >
                    <ProductVisual categoryId={product.category_id} subcategory={product.subcategory} image={product.image} size="sm" className="builder-image" />
                    <div className="builder-product-info">
                      <span className="product-category">{ct.sub(product.subcategory)}</span>
                      <h3>{ct.name(product)}</h3>
                      <strong>{formatEuroPrice(product.proposed_price_eur)}</strong>
                      {selected[product.id] ? (
                        <div className="quantity-control builder-stepper">
                          <button aria-label={t("less")} onClick={() => change(product.id, -1)}>
                            <Minus size={15} />
                          </button>
                          <strong>{selected[product.id]}</strong>
                          <button aria-label={t("more")} onClick={() => change(product.id, 1)}>
                            <Plus size={15} />
                          </button>
                        </div>
                      ) : (
                        <button className="builder-add" onClick={() => change(product.id, 1)}>
                          {t("addToPack")} <Plus size={16} />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <div className="builder-review">
              <h2>{t("review")}</h2>
              <p>{t("selected", { n: itemCount })}</p>
              {Object.entries(selected).map(([id, quantity]) => (
                <div key={id}>
                  <span>{(() => { const p = products.find((x) => x.id === id); return p ? ct.name(p) : id; })()}</span>
                  <strong>× {quantity}</strong>
                </div>
              ))}
            </div>
          )}
          <div className="builder-step-actions">
            {step > 1 && (
              <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>
                {t("prev")}
              </button>
            )}
            {step < 3 && (
              <button
                className="btn btn-primary"
                onClick={() => setStep(step + 1)}
                disabled={step === 2 && !itemCount}
              >
                {t("next")}
              </button>
            )}
          </div>
        </section>
        <aside className="pack-summary builder-summary">
          <span className="eyebrow">{t("yourSel")}</span>
          <h2>{t("custom")}</h2>
          <p>{t("items", { n: itemCount })}</p>
          {Object.entries(selected).map(([id, quantity]) => (
            <div className="summary-item" key={id}>
              <strong>{(() => { const p = products.find((x) => x.id === id); return p ? ct.name(p) : id; })()}</strong>
              <small>× {quantity}</small>
            </div>
          ))}
          <div className="builder-shipping">
            <Truck size={17} />
            <span>
              {total >= commerceConfig.freeShippingThreshold
                ? t("freeReached")
                : t("freeLeft", { amount: formatEuroPrice(commerceConfig.freeShippingThreshold - total) })}
              <i>
                <b style={{ width: `${shippingProgress(total)}%` }} />
              </i>
            </span>
          </div>
          <div className="summary-total">
            <span>{t("total")}</span>
            <strong>{formatEuroPrice(totals.subtotal)}</strong>
          </div>
          {step === 3 && (
            <button className="summary-cta" disabled={!itemCount} onClick={save}>
              <ShoppingBag size={16} /> {editingId ? t("saveChanges") : t("addCart")}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
