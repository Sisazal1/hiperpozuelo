import { setRequestLocale } from "next-intl/server";
import LegalNotice from "@/components/legal/LegalNotice";
import { Link } from "@/i18n/routing";
import { siteConfig } from "@/config/site";
export default async function LegalPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <div className="commerce-page info-page">
      <div className="commerce-container" lang="es">
        <span className="eyebrow">Información legal</span>
        <h1>Aviso legal</h1>
        <LegalNotice />
        <p>
          Titular de esta web: {siteConfig.legalName}
          {siteConfig.taxId ? `, CIF ${siteConfig.taxId}` : ""}
          {siteConfig.address ? `, ${siteConfig.address}` : ""}
          {siteConfig.contact ? `. Contacto: ${siteConfig.contact}` : ""}.
        </p>
        <p>
          Los textos, la marca y el diseño pertenecen a su titular. Puedes enlazar la web y usarla para comprar; no está permitido copiarla con fines comerciales. Se aplica la ley española.
        </p>
        <Link href="/" className="btn btn-primary">
          Volver a inicio
        </Link>
      </div>
    </div>
  );
}
