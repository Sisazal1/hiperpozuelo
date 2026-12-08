import { catalog } from "./index";
import imageManifest from "@/data/product-images.json";
import type { Product } from "@/types/catalog";

// Fotos de producto y de pack registradas en product-images.json (clave: slug del producto o
// «pack-<id>»), generadas con ChatGPT por decisión de Simón (2026-12-06). Sin foto, la UI muestra
// el visual de categoría (ProductVisual).
const manifest = imageManifest as Record<string, { widths?: Record<string, { webp: string }> }>;
export const photoFor = (key: string) => Object.values(manifest[key]?.widths ?? {})[0]?.webp;

const ALL: Product[] = catalog.products.map((product) => ({
  ...product,
  image: photoFor(product.slug) ?? product.image,
}));
const BY_ID = new Map(ALL.map((p) => [p.id, p]));
const BY_SLUG = new Map(ALL.map((p) => [p.slug, p]));

export const getAllProducts = () => ALL;
export const getProductById = (id: string) => BY_ID.get(id);
export const getProductBySlug = (slug: string) => BY_SLUG.get(slug);
export const getProductsByCategory = (categoryId: string) => ALL.filter((p) => p.category_id === categoryId);

const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase()
    .trim();
const searchSynonyms: Record<string, string[]> = {
  toalla: ["paño", "textil"],
  pano: ["paño", "textil"],
  sarten: ["cocina"],
  cacerola: ["cocina"],
  utensilios: ["utensilio", "cocina"],
  boli: ["bolígrafo"],
  basura: ["residuos", "bolsas"],
};
const INDEX = ALL.map((p) => ({
  p,
  text: normalizeSearch(`${p.name_es} ${p.name_en} ${p.subcategory} ${p.description_es}`),
  name: normalizeSearch(p.name_es),
}));
/** `nameOf`: nombre en el idioma activo; se busca también por él (además del español y el inglés). */
export const searchProducts = (query: string, nameOf?: (p: Product) => string) => {
  const q = normalizeSearch(query);
  if (!q) return ALL;
  const terms = [q, ...(searchSynonyms[q] || []).map(normalizeSearch)];
  const index = nameOf ? INDEX.map((e) => ({ ...e, local: normalizeSearch(nameOf(e.p)) })) : INDEX.map((e) => ({ ...e, local: e.name }));
  return index
    .filter(({ text, local }) => terms.some((t) => text.includes(t) || local.includes(t)))
    .sort((a, b) => Number(b.local.startsWith(q)) - Number(a.local.startsWith(q)) || Number(b.local.includes(q)) - Number(a.local.includes(q)))
    .map(({ p }) => p);
};
