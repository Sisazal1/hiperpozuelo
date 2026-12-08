import * as THREE from "three";

const OFF = "#FAF7F2";
const RED = "#C8102E";
const ORANGE = "#EB7900"; // valor exacto de public/brand/hiper-pozuelo-logo.png

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function tex(c: HTMLCanvasElement, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
  }
  return t;
}

/** Ruido suave: papel (amp baja) o pulpa moldeada (amp alta). */
export function noise(base: string, amp: number, size = 128) {
  const [c, x] = canvas(size, size);
  x.fillStyle = base;
  x.fillRect(0, 0, size, size);
  const img = x.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * amp;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  x.putImageData(img, 0, 0);
  return tex(c, 3);
}

/** Sombra de contacto horneada (degradado radial), sin sombras dinámicas. */
export function contactShadow() {
  const [c, x] = canvas(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(40,30,20,0.42)");
  g.addColorStop(0.55, "rgba(40,30,20,0.16)");
  g.addColorStop(1, "rgba(40,30,20,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}

const PX = 256; // píxeles por unidad de escena

function fontFamily() {
  return getComputedStyle(document.body).getPropertyValue("--font-bricolage").trim() || "sans-serif";
}

/** Cara frontal de la tapa: banda roja con el logo real, la estancia y los pisos en un círculo, y la curva naranja. */
export function frontFace(w: number, h: number, word: string, floors: number, logo: HTMLImageElement | null) {
  const [c, x] = canvas(Math.round(w * PX), Math.round(h * PX));
  const W = c.width;
  const H = c.height;
  x.fillStyle = OFF;
  x.fillRect(0, 0, W, H);
  // Curva naranja que dobla la esquina derecha (sigue en la cara lateral).
  x.strokeStyle = ORANGE;
  x.lineWidth = W * 0.07;
  x.beginPath();
  x.ellipse(W * 1.18, H * 1.05, W * 0.36, H * 0.82, 0, Math.PI * 0.98, Math.PI * 1.5);
  x.stroke();
  // Banda roja vertical con el logo real (blanco sobre transparente), girado.
  const bx = W * 0.14;
  const bw = W * 0.2;
  x.fillStyle = RED;
  x.fillRect(bx, 0, bw, H);
  if (logo) {
    // Proporción original; centrado algo abajo para que la lengüeta no lo tape.
    const k = Math.min((H * 0.62) / logo.width, (bw * 0.78) / logo.height);
    const lw = logo.width * k;
    const lh = logo.height * k;
    x.save();
    x.translate(bx + bw / 2, H * 0.56);
    x.rotate(-Math.PI / 2);
    x.drawImage(logo, -lw / 2, -lh / 2, lw, lh);
    x.restore();
  }
  // Estancia + número de pisos.
  const fam = fontFamily();
  const size = Math.min(H * 0.2, (W * 0.5) / Math.max(4, word.length) * 1.55);
  x.fillStyle = "#1A1A1A";
  x.font = `700 ${size}px ${fam}`;
  x.textBaseline = "alphabetic";
  const tx = bx + bw + W * 0.05;
  const ty = H * 0.86;
  x.fillText(word, tx, ty);
  const r = size * 0.34;
  const cx = tx + r;
  const cy = ty - size * 1.05 - r;
  x.lineWidth = size * 0.06;
  x.strokeStyle = "#1A1A1A";
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.stroke();
  x.font = `700 ${r * 1.15}px ${fam}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(String(floors), cx, cy + r * 0.06);
  return tex(c);
}

/** Lateral derecho: continuación de la curva naranja. */
export function sideFace(d: number, h: number) {
  const [c, x] = canvas(Math.round(d * PX), Math.round(h * PX));
  const W = c.width;
  const H = c.height;
  x.fillStyle = OFF;
  x.fillRect(0, 0, W, H);
  x.strokeStyle = ORANGE;
  x.lineWidth = W * 0.1;
  x.beginPath();
  x.ellipse(-W * 0.2, H * 1.05, W * 0.62, H * 0.7, 0, Math.PI * 1.5, Math.PI * 1.98);
  x.stroke();
  return tex(c);
}

/** Tapa: la banda roja sigue de delante hacia atrás. */
export function topFace(w: number, d: number) {
  const [c, x] = canvas(Math.round(w * PX), Math.round(d * PX));
  x.fillStyle = OFF;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = RED;
  x.fillRect(c.width * 0.14, 0, c.width * 0.2, c.height);
  return tex(c);
}

export function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}

export const COLORS = { OFF, RED, ORANGE };
