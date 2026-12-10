import type { Metadata } from "next";
import { SheetPlanner } from "@/components/studio/sheet-planner";
import { StudioShell } from "@/components/studio/studio-shell";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.studio.sheet.title,
    description: t.studio.sheet.lead,
    alternates: languageAlternates(locale, "/studio/sheet"),
    robots: { index: false, follow: false },
  };
}

export default async function SheetPlannerPage() {
  const { t, href } = await getI18n();
  return (
    <StudioShell
      index="03"
      label={t.studio.kicker}
      meta={t.studio.tools.sheet.title}
      title={t.studio.sheet.title}
      lead={t.studio.sheet.lead}
      backHref={href("/studio")}
      backLabel={t.studio.back}
    >
      <SheetPlanner />
    </StudioShell>
  );
}
