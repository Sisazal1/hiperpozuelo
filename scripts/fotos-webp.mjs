// PNG de work/fotos-ia/png -> public/products/<id>.webp (1024 px) y registro en src/data/product-images.json.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
const src = process.argv[2] ?? "work/fotos-ia/png";
const out = "public/products";
const manifestFile = "src/data/product-images.json";
fs.mkdirSync(out, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
for (const f of fs.readdirSync(src).filter((f) => f.endsWith(".png"))) {
  const id = f.slice(0, -4);
  const dest = path.join(out, `${id}.webp`);
  const info = await sharp(path.join(src, f)).resize(1024, 1024, { fit: "cover" }).webp({ quality: 82 }).toFile(dest);
  manifest[id] = { source: "chatgpt", widths: { "1024": { webp: `/products/${id}.webp` } } };
  console.log(id, Math.round(info.size / 1024), "KB");
}
fs.writeFileSync(manifestFile, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
