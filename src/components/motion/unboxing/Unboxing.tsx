"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useMotionValueEvent } from "motion/react";
import type { UnboxItem } from "./UnboxingScene";
import { useCanAnimate, useNear, useScrollProgress } from "./useScrollProgress";
import { PHASE } from "./easing";
import { useTranslations } from "next-intl";
import "./unboxing.css";

// three.js solo se descarga aquí, en diferido y a un viewport de distancia.
const UnboxingScene = dynamic(() => import("./UnboxingScene"), { ssr: false });

type Props = {
  items: UnboxItem[];
  floors: number;
  word: string;
  title: string;
  total: string;
  tagline: string;
  photo: string | null;
  onAdd: () => void;
};

/**
 * Unboxing de la caja «La Torre» al hacer scroll (sección fija de 250 vh). El progreso del scroll mueve la escena
 * hacia delante y hacia atrás. Con reduced-motion, ahorro de datos o sin WebGL: foto estática y lista.
 * La lista de productos existe siempre en el HTML; el canvas es decorativo (aria-hidden).
 */
export default function Unboxing({ items, floors, word, title, total, tagline, photo, onAdd }: Props) {
  const t = useTranslations("unbox");
  const section = useRef<HTMLElement>(null);
  const labels = useRef<(HTMLLIElement | null)[]>([]);
  const progress = useScrollProgress(section);
  const near = useNear(section);
  const can = useCanAnimate();
  const anim = can !== false;
  const [end, setEnd] = useState(false);
  useMotionValueEvent(progress, "change", (p) => setEnd(p >= PHASE.end[0] + 0.03));
  const showEnd = !anim || end;

  return (
    <section ref={section} className="unbox" data-mode={anim ? "anim" : "static"} aria-labelledby="unbox-title">
      <div className="unbox-stage">
        <h2 id="unbox-title" className="unbox-title">
          {title}
        </h2>
        {anim && near && can && <UnboxingScene items={items} floors={floors} word={word} progress={progress} labels={labels} />}
        {!anim && photo && (
          <div className="unbox-photo">
            <Image src={photo} alt={`${title}: la caja abierta con lo que incluye`} fill sizes="(max-width: 768px) 100vw, 560px" />
          </div>
        )}
        <ul className="unbox-list">
          {items.map((it, i) => (
            <li key={it.id} ref={(el) => void (labels.current[i] = el)}>
              <span>{it.name}</span>
              <b>{it.price}</b>
            </li>
          ))}
        </ul>
        <div className="unbox-end" data-show={showEnd || undefined} inert={!showEnd}>
          <p className="unbox-total">
            <span>{t("total")}</span> <b>{total}</b>
          </p>
          <p className="unbox-tagline">{tagline}</p>
          <button type="button" className="btn btn-primary btn-lg" onClick={onAdd}>
            <ShoppingBag size={18} aria-hidden="true" /> {t("add", { total })}
          </button>
        </div>
      </div>
    </section>
  );
}
