import { Link } from "@/i18n/routing";
import Image from "next/image";
import { ArrowRight, Check, ChevronDown, Lock, RotateCcw, Store, Truck } from "lucide-react";
import { getAllCategories } from "@/lib/catalog/categories";
import { getAllProducts } from "@/lib/catalog/products";
import { getAllBundles, calculateBundleTotal } from "@/lib/catalog/bundles";
import { families } from "@/lib/catalog/families";
import { formatEuroPrice } from "@/lib/catalog/pricing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { useCatalogT } from "@/i18n/catalog";
import { alternates } from "@/i18n/seo";
import FaqList from "@/components/faq/FaqList";
import { commerceConfig } from "@/config/commerce";
import { categoryIcon } from "@/components/catalog/ProductVisual";
import PackConfigurator from "@/components/home/PackConfigurator";
import ProductRail from "@/components/home/ProductRail";
import HeroParallax from "@/components/home/HeroParallax";

const categories = getAllCategories();
const products = getAllProducts();
const bundles = getAllBundles();

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return { alternates: alternates("/", locale) };
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  return <HomeView t={t} locale={locale} />;
}

function HomeView({ t, locale }: { t: Awaited<ReturnType<typeof getTranslations<"home">>>; locale: string }) {
  const ct = useCatalogT();
  const free = formatEuroPrice(commerceConfig.freeShippingThreshold, locale);
  const price = (n: number) => formatEuroPrice(n, locale);
  // Titular animado palabra a palabra; en chino, por frase (no por carácter).
  const headline = t("hero.title").split(locale === "zh" ? /(?<=[，。])/ : /\s+/).filter(Boolean);
  const rail = categories
    .flatMap((c) => products.filter((p) => p.category_id === c.id).slice(0, 2))
    .slice(0, 12);
  return (
    <>
      <section className="hp-hero" aria-labelledby="hero-title">
        <HeroParallax>
          <Image src="/ai/hero-home.webp" alt="" fill sizes="100vw" priority className="hp-hero-img" />
        </HeroParallax>
        <div className="hp-hero-scrim" aria-hidden="true" />
        <div className="hp-hero-inner">
          <span className="eyebrow hp-hero-eyebrow">{t("hero.eyebrow")}</span>
          <h1 id="hero-title" className="hp-hero-title">
            {headline.map((w, i) => (
              <span className="hp-hero-word" key={i} style={{ ["--i" as string]: i }}>
                <span>{w}</span>{locale === "zh" ? "" : " "}
              </span>
            ))}
          </h1>
          <p className="hp-hero-lede">
            {t("hero.lede")}
          </p>
          <div className="hp-hero-actions">
            <Link className="btn btn-primary btn-lg" href="/packs">
              {t("hero.cta")} <ArrowRight size={18} className="flip-rtl" />
            </Link>
            <Link className="btn btn-ghost-light btn-lg" href="/shop">
              {t("hero.cta2")}
            </Link>
          </div>
          <ul className="hp-hero-trust">
            <li>
              <Truck size={16} aria-hidden="true" /> {t("hero.trust1", { free })}
            </li>
            <li>
              <Store size={16} aria-hidden="true" /> {t("hero.trust2")}
            </li>
            <li>
              <Lock size={16} aria-hidden="true" /> {t("hero.trust3")}
            </li>
          </ul>
        </div>
        <a className="hp-hero-scroll" href="#estancias" aria-label={t("hero.scroll")}>
          <ChevronDown size={20} />
        </a>
      </section>

      <section className="hp-home-section" id="estancias" aria-labelledby="rooms-title">
        <div className="hp-home-section-heading" data-reveal>
          <div>
            <span className="eyebrow">{t("rooms.eyebrow")}</span>
            <h2 id="rooms-title">{t("rooms.title")}</h2>
          </div>
          <p>{t("rooms.text")}</p>
        </div>
        <ul className="hp-room-grid" data-reveal-stagger>
          {families.map((family, i) => {
            const fb = bundles.filter((b) => b.category_id === family.id);
            const from = Math.min(...fb.map(calculateBundleTotal));
            return (
              <li key={family.id} data-reveal>
                <Link className="hp-room-card" href={`/packs/${family.id}/medium`}>
                  <span className="hp-room-media">
                    <Image src={family.image} alt="" fill sizes="(max-width: 700px) 50vw, 25vw" priority={i < 2} />
                  </span>
                  <span className="hp-room-copy">
                    <span className="hp-room-name">{ct.fam(family)}</span>
                    <span className="hp-room-from">
                      {t.rich("rooms.from", { price: price(from), b: (c) => <strong>{c}</strong> })}
                    </span>
                  </span>
                  <span className="hp-room-arrow" aria-hidden="true">
                    <ArrowRight size={18} className="flip-rtl" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="hp-value-marquee" aria-hidden="true">
        <div className="hp-value-marquee-track">
          {[0, 1].map((k) => (
            <span key={k}>
              {[t("marquee.a"), t("marquee.b"), t("marquee.c", { free }), t("marquee.d"), t("marquee.e")].map((m) => (
                <span key={m}>
                  {m} <i>✶</i>{" "}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <section className="hp-home-section hp-configurator-section" aria-labelledby="config-title">
        <div className="hp-home-section-heading" data-reveal>
          <div>
            <span className="eyebrow">{t("config.eyebrow")}</span>
            <h2 id="config-title">{t("config.title")}</h2>
          </div>
          <p>{t("config.text")}</p>
        </div>
        <PackConfigurator />
      </section>

      <section className="hp-home-section" aria-labelledby="cats-title">
        <div className="hp-home-section-heading" data-reveal>
          <div>
            <span className="eyebrow">{t("cats.eyebrow")}</span>
            <h2 id="cats-title">{t("cats.title")}</h2>
          </div>
          <Link className="text-link" href="/shop">
            {t("cats.all")} <ArrowRight size={16} className="flip-rtl" />
          </Link>
        </div>
        <ul className="hp-category-grid" data-reveal-stagger>
          {categories.map((category) => {
            const Icon = categoryIcon(category.id);
            const count = products.filter((p) => p.category_id === category.id).length;
            return (
              <li key={category.id} data-reveal>
                <Link href={`/category/${category.id}`} className={`hp-category-card pv-cat-${category.id}`}>
                  <span className="hp-category-icon" aria-hidden="true">
                    <Icon strokeWidth={1.4} />
                  </span>
                  <span className="hp-category-copy">
                    <strong>{ct.cat(category)}</strong>
                    <small>{t("cats.count", { count })}</small>
                  </span>
                  <ArrowRight size={18} className="hp-category-arrow flip-rtl" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="hp-home-section hp-rail-section" aria-labelledby="rail-title">
        <div className="hp-home-section-heading" data-reveal>
          <div>
            <span className="eyebrow">{t("rail.eyebrow")}</span>
            <h2 id="rail-title">{t("rail.title")}</h2>
          </div>
          <Link className="text-link" href="/shop">
            {t("rail.all")} <ArrowRight size={16} className="flip-rtl" />
          </Link>
        </div>
        <ProductRail products={rail} />
      </section>

      <section className="hp-home-section how-section" aria-labelledby="how-title">
        <div className="hp-home-section-heading" data-reveal>
          <div>
            <span className="eyebrow">{t("how.eyebrow")}</span>
            <h2 id="how-title">{t("how.title")}</h2>
          </div>
        </div>
        <ol className="hp-how-steps" data-reveal-stagger>
          {[
            [t("how.s1"), t("how.s1t")],
            [t("how.s2"), t("how.s2t")],
            [t("how.s3"), t("how.s3t", { free })],
          ].map(([title, text], i) => (
            <li key={title} data-reveal>
              <span className="hp-how-num">{String(i + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <div className="hp-home-faq" data-reveal>
          <h3>{t("faqTitle")}</h3>
          <FaqList homeOnly />
        </div>
      </section>

      <section className="hp-create-pack" data-reveal="scale" aria-labelledby="create-title">
        <div>
          <span className="eyebrow">{t("create.eyebrow")}</span>
          <h2 id="create-title">{t("create.title")}</h2>
          <p>{t("create.text")}</p>
          <ul className="hp-create-pack-points">
            <li>
              <Check size={16} aria-hidden="true" /> {t("create.p1")}
            </li>
            <li>
              <RotateCcw size={16} aria-hidden="true" /> {t("create.p2")}
            </li>
          </ul>
        </div>
        <Link className="btn btn-primary btn-lg" href="/build-pack">
          {t("create.cta")} <ArrowRight size={18} className="flip-rtl" />
        </Link>
      </section>
    </>
  );
}
