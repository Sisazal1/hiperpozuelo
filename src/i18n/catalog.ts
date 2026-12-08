import { useTranslations } from "next-intl";
import { families } from "@/lib/catalog/families";
import type { Bundle, Category, Product } from "@/types/catalog";

// Textos del catálogo por idioma (src/data/i18n/catalog.<loc>.json, inyectados en los mensajes bajo
// `catalog`). Lo que falte cae al español del JSON semilla, nunca vacío.
export const subKey = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type Fam = (typeof families)[number];

export function useCatalogT() {
  const t = useTranslations("catalog");
  const get = (key: string, fallback: string) => (t.has(key) ? (t.raw(key) as string) : fallback);
  return {
    name: (p: Pick<Product, "id" | "name_es">) => get(`p.${p.id}.name`, p.name_es),
    desc: (p: Pick<Product, "id" | "description_es">) => get(`p.${p.id}.desc`, p.description_es),
    sub: (s: string) => get(`sub.${subKey(s)}`, s),
    cat: (c: Pick<Category, "id" | "name_es">) => get(`c.${c.id}.name`, c.name_es),
    catDesc: (c: Pick<Category, "id" | "description_es">) => get(`c.${c.id}.desc`, c.description_es),
    bundle: (b: Pick<Bundle, "id" | "name_es">) => get(`b.${b.id}.name`, b.name_es),
    bundleDesc: (b: Pick<Bundle, "id" | "description_es">) => get(`b.${b.id}.desc`, b.description_es),
    fam: (f: Pick<Fam, "id" | "label" | "intro" | "tagline">, field: "label" | "intro" | "tagline" = "label") =>
      get(`fam.${f.id}.${field}`, f[field]),
  };
}
export type CatalogT = ReturnType<typeof useCatalogT>;
