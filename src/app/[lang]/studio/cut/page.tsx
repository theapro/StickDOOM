import type { Metadata } from "next";
import { CutGuide } from "@/components/studio/cut-guide";
import { StudioShell } from "@/components/studio/studio-shell";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.studio.cut.title,
    description: t.studio.cut.lead,
    alternates: languageAlternates(locale, "/studio/cut"),
    robots: { index: false, follow: false },
  };
}

export default async function CutGuidePage() {
  const { t, href } = await getI18n();
  return (
    <StudioShell
      index="04"
      label={t.studio.kicker}
      meta={t.studio.tools.cut.title}
      title={t.studio.cut.title}
      lead={t.studio.cut.lead}
      backHref={href("/studio")}
      backLabel={t.studio.back}
    >
      <CutGuide />
    </StudioShell>
  );
}
