"use client";
import { useEffect, useState, type RefObject } from "react";
import { useScroll } from "motion/react";

/** Progreso 0–1 del scroll a lo largo de la sección fija: lo único que mueve la escena (sin temporizadores). */
export function useScrollProgress(target: RefObject<HTMLElement | null>) {
  return useScroll({ target, offset: ["start start", "end end"] }).scrollYProgress;
}

/** true cuando la sección está a menos de un viewport: solo entonces se descarga three.js. */
export function useNear(target: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = target.current;
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [target, near]);
  return near;
}

/** Sin animación: reduced-motion, ahorro de datos o sin WebGL → foto estática. */
export function useCanAnimate() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    let gl = false;
    try {
      const c = document.createElement("canvas");
      gl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {}
    setOk(!reduced && !save && gl);
  }, []);
  return ok;
}
