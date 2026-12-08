import type { Metadata } from "next";
import { pageMeta } from "@/i18n/seo";
import { notFound } from "next/navigation";
import { ordersEnabled } from "@/config/commerce";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> =>
  pageMeta(params, "pedido", "/pedido");

export default function Layout({ children }: { children: React.ReactNode }) {
  if (!ordersEnabled) notFound();
  return children;
}
