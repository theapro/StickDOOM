import type { Metadata } from "next";
import { ExploreCatalog } from "@/components/explore/explore-catalog";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.explore.posters.title,
    description: t.explore.posters.description,
    alternates: languageAlternates(locale, "/explore/posters"),
  };
}

export default function PostersExplorePage() {
  return <ExploreCatalog tab="posters" />;
}
