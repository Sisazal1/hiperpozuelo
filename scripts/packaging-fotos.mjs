// Fotos del packaging «La Torre» (work/packaging-concepto/fotos) → public/products/caja y registro.
// - familia-<id>: caja cerrada 4:5 (con el logo real superpuesto, carpeta logo/) a 400/800/1600 en WebP y AVIF.
// - pack-<bundle>: caja abierta 4:5 a 400/800/1600 + versión cuadrada 1024 (galería 1:1, sin recortar el asa),
//   que pasa a ser la foto principal del pack. La foto plana anterior queda como pack-<bundle>-plano (2.ª de la galería).
import fs from "node:fs";
import sharp from "sharp";

const SRC = "work/packaging-concepto/fotos";
const OUT = "public/products/caja";
const manifestFile = "src/data/product-images.json";
fs.mkdirSync(OUT, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));

async function sizes(file, id) {
  const widths = {};
  for (const w of [400, 800, 1600]) {
    const img = sharp(file).resize(w, Math.round((w * 5) / 4), { fit: "cover" });
    await img.clone().webp({ quality: 80 }).toFile(`${OUT}/${id}-${w}.webp`);
    await img.clone().avif({ quality: 55 }).toFile(`${OUT}/${id}-${w}.avif`);
    widths[w] = { webp: `/products/caja/${id}-${w}.webp`, avif: `/products/caja/${id}-${w}.avif` };
  }
  return widths;
}

// Cuadrado sin recorte: se amplía el lienzo con el color medio de los bordes laterales de la foto.
async function square(file, dest) {
  const { data, info } = await sharp(file).resize(820, 1024, { fit: "cover" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const acc = [0, 0, 0];
  let n = 0;
  for (let y = 0; y < info.height; y++)
    for (const x of [0, 1, 2, info.width - 3, info.width - 2, info.width - 1]) {
      const i = (y * info.width + x) * 3;
      acc[0] += data[i];
      acc[1] += data[i + 1];
      acc[2] += data[i + 2];
      n++;
    }
  const [r, g, b] = acc.map((v) => Math.round(v / n));
  const pad = (1024 - info.width) / 2;
  await sharp(data, { raw: info })
    .extend({ left: Math.floor(pad), right: Math.ceil(pad), background: { r, g, b } })
    .webp({ quality: 82 })
    .toFile(dest);
}

for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith(".png"))) {
  const id = f.slice(0, -4);
  if (id.startsWith("familia-")) {
    const withLogo = `${SRC}/logo/${f}`;
    manifest[id] = { source: "chatgpt", kind: "packaging", widths: await sizes(fs.existsSync(withLogo) ? withLogo : `${SRC}/${f}`, id) };
  } else if (id.startsWith("pack-")) {
    const main = `public/products/${id}.webp`;
    const flat = `public/products/${id}-plano.webp`;
    if (!fs.existsSync(flat) && fs.existsSync(main)) fs.renameSync(main, flat);
    if (fs.existsSync(flat)) manifest[`${id}-plano`] = { source: "chatgpt", widths: { 1024: { webp: `/products/${id}-plano.webp` } } };
    await square(`${SRC}/${f}`, main);
    manifest[id] = { source: "chatgpt", kind: "packaging", widths: { 1024: { webp: `/products/${id}.webp` } } };
    manifest[`${id}-caja`] = { source: "chatgpt", kind: "packaging", widths: await sizes(`${SRC}/${f}`, id) };
  }
  console.log("ok", id);
}
fs.writeFileSync(manifestFile, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
