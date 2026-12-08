import { ChevronDown } from "lucide-react";
import { useFaq } from "@/lib/faq";

/** Preguntas frecuentes en el idioma activo (servidor o cliente). */
export default function FaqList({ homeOnly = false, firstOpen = false, reveal = false }: { homeOnly?: boolean; firstOpen?: boolean; reveal?: boolean }) {
  const faq = useFaq().filter((f) => !homeOnly || f.home);
  return (
    <>
      {faq.map(({ q, a }, i) => (
        <details key={q} className="faq-item" open={firstOpen && i === 0} data-reveal={reveal || undefined}>
          <summary>
            {q}
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <div className="faq-answer">
            <p>{a}</p>
          </div>
        </details>
      ))}
    </>
  );
}
