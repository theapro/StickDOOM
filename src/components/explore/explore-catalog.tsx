import Link from "next/link";
import { Catalog, type CatalogItem } from "@/components/explore/catalog";
import { ComingSoonTile } from "@/components/packs/coming-soon";
import { PackCard } from "@/components/packs/pack-card";
import { SectionHead } from "@/components/ui/section-head";
import { siteConfig } from "@/config/site";
import { locales } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { getCatalogSummary, getCategories, getPacksForTab, type CatalogTab } from "@/lib/catalog";
import { cn } from "@/lib/cn";

const tabs: { id: CatalogTab; href: string }[] = [
  { id: "stickers", href: "/explore/stickers" },
  { id: "posters", href: "/explore/posters" },
];

export async function ExploreCatalog({ tab }: { tab: CatalogTab }) {
  const { locale, t, href } = await getI18n();
  const packs = getPacksForTab(tab);
  const posters = tab === "posters";
  const copy = posters ? t.explore.posters : t.explore;
  const items: CatalogItem[] = packs.map((pack, order) => ({
    id: pack.id,
    order,
    name: pack.name,
    category: pack.category[locale],
    price: pack.price,
    haystack: [
      pack.name,
      pack.code,
      ...locales.flatMap((value) => [pack.description[value], pack.category[value]]),
      ...pack.stickers.map((sticker) => sticker.name),
    ]
      .join(" ")
      .toLowerCase(),
  }));
  const cards = Object.fromEntries(
    packs.map((pack, index) => [pack.id, <PackCard key={pack.id} pack={pack} eager={index < 4} />]),
  );

  return (
    <div className="shell pb-20 pt-5 sm:pb-24 sm:pt-8 md:pb-32 md:pt-14">
      <SectionHead
        index="SD"
        label={t.home.catalog}
        meta={getCatalogSummary(locale, t, packs)}
        className="max-sm:[&>span:last-child]:max-w-[55%] max-sm:[&>span:last-child]:truncate"
      />

      <header className="mt-7 sm:mt-10 md:mt-14 lg:grid lg:grid-cols-12 lg:items-end lg:gap-10">
        <h1 className="type-h1 text-[clamp(1.875rem,9.5vw,7.5rem)] sm:text-[clamp(2.25rem,8vw,7.5rem)] lg:col-span-8">
          {copy.heading[0]}
          <br className="hidden lg:block" />
          <span className="lg:hidden"> </span>
          {copy.heading[1]}
          <span className="text-accent">.</span>
        </h1>
        <p className="type-lead mt-4 max-w-md text-muted sm:mt-5 lg:col-span-4 lg:mt-0 lg:justify-self-end lg:text-right">
          {format(copy.lead, { name: siteConfig.name, marketplace: siteConfig.marketplace })}
        </p>
      </header>

      <nav aria-label={t.explore.tabsLabel} className="mt-8 grid grid-cols-2 border-b border-line sm:mt-10 sm:flex sm:gap-8">
        {tabs.map((item) => {
          const active = item.id === tab;
          return (
            <Link
              key={item.id}
              href={href(item.href)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "label -mb-px border-b-2 py-3.5 text-center transition-colors sm:px-1 sm:text-left",
                active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.explore.tabs[item.id]}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 sm:mt-8">
        <Catalog
          items={items}
          categories={getCategories(locale, packs)}
          cards={cards}
          footer={!posters && packs.length < 8 ? <ComingSoonTile /> : null}
          unit={posters ? t.kinds.posters.count : undefined}
          copy={
            posters
              ? {
                  searchLabel: t.explore.posters.searchLabel,
                  searchPlaceholder: t.explore.posters.searchPlaceholder,
                  noMatchQuery: t.explore.posters.noMatchQuery,
                  noMatchFilter: t.explore.posters.noMatchFilter,
                  noMatchHint: t.explore.posters.noMatchHint,
                }
              : undefined
          }
        />
      </div>
    </div>
  );
}
