import Link from "next/link";
import { ArrowGlyph, buttonClasses } from "@/components/ui/button";
import { count, format } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import type { StickerPack } from "@/lib/types";
import { cn } from "@/lib/cn";
import { BuyButton } from "./buy-button";
import { PackCoverFan } from "./pack-cover";
import { Price } from "./price";

export const packCardSizes =
  "(min-width: 1280px) 10vw, (min-width: 1024px) 13vw, (min-width: 640px) 20vw, 40vw";

export async function PackCard({
  pack,
  eager = false,
}: {
  pack: StickerPack;
  eager?: boolean;
}) {
  const { locale, t, href: localize } = await getI18n();
  const href = localize(`/pack/${pack.slug}`);
  const poster = pack.kind === "posters";
  return (
    <article className="group/card flex h-full flex-col">
      <Link
        href={href}
        prefetch
        aria-label={format(poster ? t.pack.viewPosterDetails : t.pack.viewDetails, { name: pack.name })}
        className={cn(
          "group relative block overflow-hidden bg-card transition-[transform,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-[0_24px_40px_-28px_rgba(17,17,17,0.45)]",
          poster ? "aspect-[3/4]" : "aspect-4/5",
        )}
      >
        <PackCoverFan pack={pack} sizes={packCardSizes} eager={eager} />
        <span
          className={cn(
            "label absolute left-3 top-3 sm:left-4 sm:top-4",
            poster ? "bg-paper/80 px-1.5 py-0.5 text-ink backdrop-blur-sm" : "text-ink",
          )}
        >
          {pack.code}
        </span>
        <span
          className={cn(
            "label absolute right-3 top-3 max-w-[45%] truncate text-right sm:right-4 sm:top-4",
            poster ? "bg-paper/80 px-1.5 py-0.5 text-muted backdrop-blur-sm" : "text-muted",
          )}
        >
          {pack.category[locale]}
        </span>
        <span
          className={cn(
            "label absolute bottom-3 left-3 inline-flex items-center gap-2 opacity-100 transition-opacity duration-300 sm:bottom-4 sm:left-4 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100",
            poster ? "bg-paper/85 px-1.5 py-0.5 text-ink backdrop-blur-sm" : "text-ink",
          )}
        >
          {poster ? t.pack.viewPoster : t.pack.viewPack}
          <ArrowGlyph className="size-3.5" />
        </span>
      </Link>

      <div className="flex flex-1 flex-col border-b border-line pb-4 pt-4 sm:pb-5 sm:pt-5">
        <div className="flex items-baseline justify-between gap-3 sm:gap-4">
          <h3 className="min-w-0 font-display text-lg font-bold tracking-[-0.03em] sm:text-xl">
            <Link href={href} className="hover:underline hover:underline-offset-4">
              {pack.name}
            </Link>
          </h3>
          <Price pack={pack} className="shrink-0" amountClassName="text-sm" />
        </div>
        <p className="label mt-1.5 truncate text-muted sm:mt-2">
          {count(locale, pack.itemCount, t.kinds[pack.kind].count)}
          {pack.material && ` · ${pack.material[locale]}`}
        </p>
        {/* Reserve exactly two lines so every card's buttons start at the same height. */}
        <p className="mt-2.5 line-clamp-2 hidden min-h-[calc(2*1.625*0.9375rem)] text-[0.9375rem] leading-relaxed text-muted sm:mt-3 sm:block">
          {pack.description[locale]}
        </p>
        <div className="mt-auto flex gap-2 pt-4 sm:pt-5">
          <Link
            href={href}
            className={cn(buttonClasses({ variant: "secondary", size: "sm" }), "min-w-0 flex-1")}
          >
            {t.pack.details}
          </Link>
          <BuyButton
            pack={pack}
            size="sm"
            unavailableLabel={t.pack.soonOnUzum}
            className="min-w-0 flex-1"
          />
        </div>
      </div>
    </article>
  );
}
