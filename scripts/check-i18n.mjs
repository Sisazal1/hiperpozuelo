// Busca texto visible en español escrito a mano en JSX (fuera del backoffice, legales y styleguide).
// Uso: node scripts/check-i18n.mjs   → sale con 1 si encuentra algo.
import fs from "node:fs";
import path from "node:path";

// Las páginas legales se quedan en español a propósito (llevan un aviso traducido).
const SKIP = /(backoffice|\/api\/|Styleguide|\/(?:aviso-legal|privacidad|cookies|condiciones|envios-y-devoluciones)\/|\/legal\/|opengraph|icon\.)/;
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name).split(path.sep).join("/"); if (e.isDirectory()) walk(p); else if (/\.tsx$/.test(e.name) && !SKIP.test(p)) files.push(p); } };
walk("src");

// Texto entre etiquetas (>Texto<) o en atributos visibles (aria-label, alt, title, placeholder).
const text = />\s*([^<>{}\n]*[A-Za-zÁÉÍÓÚáéíóúñÑ¿¡][^<>{}\n]*?)\s*</g;
const attr = /\b(aria-label|alt|title|placeholder)="([^"]*[A-Za-zÁÉÍÓÚáéíóúñ][^"]*)"/g;
const ok = (s) => /^(Hiper Pozuelo|HP-.*|Stripe|Klarna|Bizum|Google|Visa|Mastercard|PayPal|QR|IVA|×|·|€|[\d\s.,:%/+–-]+)$/i.test(s.trim()) || s.trim().length < 2;
const hits = [];
for (const f of files) {
  const src = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const lines = src.split("\n");
  lines.forEach((line, i) => {
    if (/^\s*(import|export type|type |interface )/.test(line)) return;
    for (const m of line.matchAll(text)) if (!ok(m[1]) && /[a-záéíóúñ]{3}/i.test(m[1]) && !/[=;(){}?|+]|=>|&&|\w\.\w/.test(m[1])) hits.push(`${f}:${i + 1}  «${m[1].trim()}»`);
    for (const m of line.matchAll(attr)) if (!ok(m[2])) hits.push(`${f}:${i + 1}  ${m[1]}="${m[2]}"`);
  });
}
if (hits.length) { console.error(`Textos sin traducir en JSX (${hits.length}):\n${hits.join("\n")}`); process.exit(1); }
console.log(`i18n: ${files.length} archivos TSX sin textos sueltos`);
