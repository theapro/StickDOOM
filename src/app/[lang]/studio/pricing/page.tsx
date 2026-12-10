import type { Metadata } from "next";
import { PriceHelper } from "@/components/studio/price-helper";
import { StudioShell } from "@/components/studio/studio-shell";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.studio.pricing.title,
    description: t.studio.pricing.lead,
    alternates: languageAlternates(locale, "/studio/pricing"),
    robots: { index: false, follow: false },
  };
}

export default async function StudioPricingPage() {
  const { t, href } = await getI18n();
  return (
    <StudioShell
      index="06"
      label={t.studio.kicker}
      meta={t.studio.tools.pricing.title}
      title={t.studio.pricing.title}
      lead={t.studio.pricing.lead}
      backHref={href("/studio")}
      backLabel={t.studio.back}
    >
      <PriceHelper />
    </StudioShell>
  );
}
