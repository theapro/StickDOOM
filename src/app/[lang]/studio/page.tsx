import type { Metadata } from "next";
import { StudioHub } from "@/components/studio/studio-hub";
import { getI18n, languageAlternates } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.studio.title,
    description: t.studio.description,
    alternates: languageAlternates(locale, "/studio"),
    robots: { index: false, follow: false },
  };
}

export default async function StudioPage() {
  const { t, href } = await getI18n();
  return <StudioHub t={t} href={href} />;
}
