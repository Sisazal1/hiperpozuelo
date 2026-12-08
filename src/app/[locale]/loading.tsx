"use client";
// Cliente a propósito: en el servidor, el límite de carga se pinta sin el idioma de la petición
// y next-intl leería cabeceras (500 por DYNAMIC_SERVER_USAGE en las fichas ISR).
// Esqueleto mientras carga una ruta dinámica (ficha, categoría, pack). Se pinta al instante.
import { useTranslations } from "next-intl";
export default function Loading() {
  const t = useTranslations("common");
  return (
    <div className="route-skeleton" aria-busy="true" aria-label={t("loading")}>
      <div className="skeleton sk-line" />
      <div className="skeleton sk-title" />
      <div className="skeleton sk-line" />
      <div className="sk-grid">
        {Array.from({ length: 8 }, (_, i) => (
          <div className="skeleton sk-card" key={i} style={{ animationDelay: `${i * 60}ms` }} />
        ))}
      </div>
    </div>
  );
}
