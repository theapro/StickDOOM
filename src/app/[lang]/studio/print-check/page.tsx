import type { Metadata } from "next";
import { PrintCheck } from "@/components/studio/print-check";
import { StudioShell } from "@/components/studio/studio-shell";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.studio.printCheck.title,
    description: t.studio.printCheck.lead,
    alternates: languageAlternates(locale, "/studio/print-check"),
    robots: { index: false, follow: false },
  };
}

export default async function PrintCheckPage() {
  const { t, href } = await getI18n();
  return (
    <StudioShell
      index="02"
      label={t.studio.kicker}
      meta={t.studio.tools.printCheck.title}
      title={t.studio.printCheck.title}
      lead={t.studio.printCheck.lead}
      backHref={href("/studio")}
      backLabel={t.studio.back}
    >
      <PrintCheck />
    </StudioShell>
  );
}
