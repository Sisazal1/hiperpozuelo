import type { Metadata } from "next";
import "../globals.css";
import "./backoffice.css";
import { display, sans } from "../fonts";

// Raíz propia: el backoffice (personal de la tienda) va solo en español y fuera de /[locale].
export const metadata: Metadata = { title: "Backoffice", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${display.variable} ${sans.variable}`}>
        <div className="bo">{children}</div>
      </body>
    </html>
  );
}
