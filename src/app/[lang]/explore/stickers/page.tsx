import type { Metadata } from "next";
import { ExploreCatalog } from "@/components/explore/explore-catalog";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.explore.title,
    description: t.explore.description,
    alternates: languageAlternates(locale, "/explore/stickers"),
  };
}

export default function StickersExplorePage() {
  return <ExploreCatalog tab="stickers" />;
}
