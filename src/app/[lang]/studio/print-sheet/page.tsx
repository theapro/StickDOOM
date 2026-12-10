import type { Metadata } from "next";
import { PrintSheet } from "@/components/studio/print-sheet";
import { StudioShell } from "@/components/studio/studio-shell";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.studio.printSheet.title,
    description: t.studio.printSheet.lead,
    alternates: languageAlternates(locale, "/studio/print-sheet"),
    robots: { index: false, follow: false },
  };
}

export default async function PrintSheetPage() {
  const { t, href } = await getI18n();
  return (
    <StudioShell
      index="07"
      label={t.studio.kicker}
      meta={t.studio.tools.printSheet.title}
      title={t.studio.printSheet.title}
      lead={t.studio.printSheet.lead}
      backHref={href("/studio")}
      backLabel={t.studio.back}
    >
      <PrintSheet />
    </StudioShell>
  );
}
