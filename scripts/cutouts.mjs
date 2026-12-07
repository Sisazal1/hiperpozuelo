// Recorta las fotos de producto (fondo #FAF7F2) a PNG/WebP con transparencia para la escena 3D del unboxing.
// Uso: node scripts/cutouts.mjs → public/products/cutout/<slug>.webp (512 px de lado).
import sharp from "sharp";
import { mkdir, readdir } from "node:fs/promises";

const SRC = "public/products";
const OUT = `${SRC}/cutout`;
await mkdir(OUT, { recursive: true });
const files = (await readdir(SRC)).filter((f) => f.endsWith(".webp") && !f.startsWith("pack-"));

for (const f of files) {
  const { data, info } = await sharp(`${SRC}/${f}`).resize(512, 512, { fit: "inside" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  // Color de fondo: media de las cuatro esquinas.
  const at = (x, y) => (y * w + x) * 3;
  const bg = [0, 1, 2].map((c) => [at(2, 2), at(w - 3, 2), at(2, h - 3), at(w - 3, h - 3)].reduce((s, i) => s + data[i + c], 0) / 4);
  // Fondo = lo parecido al fondo y conectado con el borde (relleno desde los bordes); lo de dentro del objeto se queda opaco.
  const T = 30;
  const near = (p) => Math.hypot(data[p * 3] - bg[0], data[p * 3 + 1] - bg[1], data[p * 3 + 2] - bg[2]) < T;
  const isBg = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const p = stack.pop();
    if (isBg[p] || !near(p)) continue;
    isBg[p] = 1;
    const x = p % w;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (p >= w) stack.push(p - w);
    if (p < w * (h - 1)) stack.push(p + w);
  }
  const mask = Buffer.alloc(w * h);
  for (let p = 0; p < w * h; p++) mask[p] = isBg[p] ? 0 : 255;
  const alpha = await sharp(mask, { raw: { width: w, height: h, channels: 1 } }).blur(0.8).extractChannel(0).raw().toBuffer();
  const rgba = Buffer.alloc(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    rgba[p * 4] = data[p * 3];
    rgba[p * 4 + 1] = data[p * 3 + 1];
    rgba[p * 4 + 2] = data[p * 3 + 2];
    rgba[p * 4 + 3] = alpha[p];
  }
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).webp({ quality: 82, alphaQuality: 90 }).toFile(`${OUT}/${f}`);
}
console.log(`${files.length} recortes en ${OUT}`);
