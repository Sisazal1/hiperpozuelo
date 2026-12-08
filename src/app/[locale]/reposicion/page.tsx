import type { Metadata } from "next";
import Refill from "@/components/subscription/Refill";
import { FactsBand, PdpFaq } from "@/components/pdp/parts";
import "@/components/subscription/subscription.css";

import { setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/i18n/seo";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => pageMeta(params, "reposicion", "/reposicion");

export default async function RefillPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <>
      <Refill />
      <FactsBand />
      <PdpFaq />
    </>
  );
}
