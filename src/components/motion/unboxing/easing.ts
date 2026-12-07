// Curvas de experience.css traducidas a JS (un solo helper para toda la escena).
// --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1) · --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const a = (a1: number, a2: number) => 1 - 3 * a2 + 3 * a1;
  const b = (a1: number, a2: number) => 3 * a2 - 6 * a1;
  const c = (a1: number) => 3 * a1;
  const at = (t: number, a1: number, a2: number) => ((a(a1, a2) * t + b(a1, a2)) * t + c(a1)) * t;
  const slope = (t: number, a1: number, a2: number) => 3 * a(a1, a2) * t * t + 2 * b(a1, a2) * t + c(a1);
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const s = slope(t, x1, x2);
      if (Math.abs(s) < 1e-6) break;
      t -= (at(t, x1, x2) - x) / s;
    }
    return at(Math.min(1, Math.max(0, t)), y1, y2);
  };
}

export const outExpo = bezier(0.16, 1, 0.3, 1);
export const spring = bezier(0.34, 1.56, 0.64, 1);
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Progreso local de un tramo [a, b] del scroll, 0–1. */
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Fases del unboxing sobre el progreso del scroll (0–1). */
export const PHASE = { turn: [0, 0.15], lid: [0.15, 0.35], trays: [0.35, 0.6], items: [0.6, 0.85], end: [0.85, 1] } as const;
