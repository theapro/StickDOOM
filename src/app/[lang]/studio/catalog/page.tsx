import type { Metadata } from "next";
import { packs } from "@/data/packs";
import { CatalogBoard } from "@/components/studio/catalog-board";
import { StudioShell } from "@/components/studio/studio-shell";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.studio.catalog.title,
    description: t.studio.catalog.lead,
    alternates: languageAlternates(locale, "/studio/catalog"),
    robots: { index: false, follow: false },
  };
}

export default async function StudioCatalogPage() {
  const { t, href } = await getI18n();
  return (
    <StudioShell
      index="05"
      label={t.studio.kicker}
      meta={t.studio.tools.catalog.title}
      title={t.studio.catalog.title}
      lead={t.studio.catalog.lead}
      backHref={href("/studio")}
      backLabel={t.studio.back}
    >
      <CatalogBoard packs={packs} />
    </StudioShell>
  );
}
