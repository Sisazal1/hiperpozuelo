import type { Metadata } from "next";
import { pageMeta } from "@/i18n/seo";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> =>
  pageMeta(params, "aviso_legal", "/aviso-legal");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
