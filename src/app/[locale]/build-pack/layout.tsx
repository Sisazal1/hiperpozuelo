import type { Metadata } from "next";
import { pageMeta } from "@/i18n/seo";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> =>
  pageMeta(params, "build_pack", "/build-pack");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
