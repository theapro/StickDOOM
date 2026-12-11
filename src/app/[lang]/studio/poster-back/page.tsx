import type { Metadata } from "next";
import { PosterBack } from "@/components/studio/poster-back";
import { StudioShell } from "@/components/studio/studio-shell";
import { getI18n, languageAlternates } from "@/i18n/server";
import { posterBackFontClassName, posterBackFontFamilies } from "./fonts";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.studio.posterBack.title,
    description: t.studio.posterBack.lead,
    alternates: languageAlternates(locale, "/studio/poster-back"),
    robots: { index: false, follow: false },
  };
}

export default async function PosterBackPage() {
  const { t, href } = await getI18n();
  return (
    <StudioShell
      index="08"
      label={t.studio.kicker}
      meta={t.studio.tools.posterBack.title}
      title={t.studio.posterBack.title}
      lead={t.studio.posterBack.lead}
      backHref={href("/studio")}
      backLabel={t.studio.back}
    >
      {/* The wrapper class makes next/font emit the @font-face rules the canvas draws with. */}
      <div className={posterBackFontClassName}>
        <PosterBack fonts={posterBackFontFamilies} />
      </div>
    </StudioShell>
  );
}
