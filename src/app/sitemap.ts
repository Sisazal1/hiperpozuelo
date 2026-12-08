import type { MetadataRoute } from "next";
import { getAllProducts } from "@/lib/catalog/products";
import { getAllCategories } from "@/lib/catalog/categories";
import { getAllBundles } from "@/lib/catalog/bundles";
import { locales, localizePath } from "@/i18n/locales";

// Una entrada por idioma y ruta, cada una con sus hreflang (x-default = español sin prefijo).
// Las páginas legales se publican solo en español: su texto no se traduce.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://hiper-pozuelo.vercel.app";
  const now = new Date();
  const shared = ["/", "/shop", "/packs", "/build-pack", "/reposicion", "/faq", "/contacto", "/pago-seguro"];
  const legal = ["/envios-y-devoluciones", "/privacidad", "/cookies", "/condiciones", "/aviso-legal"];
  const all = (path: string, priority: number) => {
    const languages: Record<string, string> = Object.fromEntries(locales.map((l) => [l, `${base}${localizePath(path, l)}`]));
    languages["x-default"] = `${base}${path}`;
    return locales.map((l) => ({ url: `${base}${localizePath(path, l)}`, lastModified: now, priority, alternates: { languages } }));
  };
  return [
    ...shared.flatMap((p) => all(p, p === "/" ? 1 : 0.6)),
    ...legal.map((p) => ({ url: `${base}${p}`, lastModified: now, priority: 0.3 })),
    ...getAllBundles().flatMap((b) => all(`/packs/${b.category_id}/${b.tier}`, 0.8)),
    ...getAllCategories().flatMap((c) => all(`/category/${c.slug ?? c.id}`, 0.7)),
    ...getAllProducts().flatMap((p) => all(`/product/${p.slug}`, 0.6)),
  ];
}
