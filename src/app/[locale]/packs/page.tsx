import PacksOverview from "@/components/packs/PacksExperience";
import { setRequestLocale } from "next-intl/server";

export default async function PacksPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <PacksOverview />;
}
