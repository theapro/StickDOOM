"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { formatPrice } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { StickerPack } from "@/lib/types";

export function CatalogBoard({ packs }: { packs: StickerPack[] }) {
  const { t, href } = useI18n();
  const copy = t.studio.catalog;
  const unit = t.common.currency.UZS;
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return packs;
    return packs.filter((pack) =>
      [pack.name, pack.code, pack.slug, pack.kind, pack.category.en].join(" ").toLowerCase().includes(needle),
    );
  }, [packs, query]);

  const summary = {
    visible: packs.filter((pack) => !pack.hidden).length,
    hidden: packs.filter((pack) => pack.hidden).length,
    listed: packs.filter((pack) => pack.uzumUrl).length,
    priced: packs.filter((pack) => pack.price !== null).length,
  };

  const copyLink = async (pack: StickerPack) => {
    if (!pack.uzumUrl) return;
    try {
      await navigator.clipboard.writeText(pack.uzumUrl);
      setCopied(pack.id);
      window.setTimeout(() => setCopied((current) => (current === pack.id ? null : current)), 1600);
    } catch {
      // Clipboard may be blocked; the Uzum open link still works.
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <p className="label text-muted">
        {format(copy.summary, {
          visible: summary.visible,
          hidden: summary.hidden,
          listed: summary.listed,
          priced: summary.priced,
        })}
      </p>

      <label className="block">
        <span className="sr-only">{copy.searchLabel}</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={copy.searchPlaceholder}
          className="h-11 w-full border-b border-ink bg-transparent text-[0.9375rem] placeholder:text-muted focus:outline-none focus-visible:border-accent"
        />
      </label>

      <div className="overflow-x-auto border border-line">
        <table className="min-w-[52rem] w-full border-collapse text-left text-sm">
          <thead className="label border-b border-line bg-card text-muted">
            <tr>
              <th className="px-4 py-3 font-normal">{copy.code}</th>
              <th className="px-4 py-3 font-normal">{copy.name}</th>
              <th className="px-4 py-3 font-normal">{copy.kind}</th>
              <th className="px-4 py-3 font-normal">{copy.items}</th>
              <th className="px-4 py-3 font-normal">{copy.price}</th>
              <th className="px-4 py-3 font-normal">{copy.uzum}</th>
              <th className="px-4 py-3 font-normal">{copy.status}</th>
              <th className="px-4 py-3 font-normal" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((pack) => {
              const price = formatPrice(pack.price, unit);
              return (
                <tr key={pack.id} className="border-b border-line last:border-b-0">
                  <td className="px-4 py-3 font-mono text-xs tracking-wide">{pack.code}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{pack.name}</div>
                    <div className="mt-0.5 text-xs text-muted">{pack.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{t.kinds[pack.kind].label}</td>
                  <td className="px-4 py-3 tabular-nums">{pack.itemCount}</td>
                  <td className="px-4 py-3 tabular-nums">{price ?? <span className="text-muted">{copy.noPrice}</span>}</td>
                  <td className="px-4 py-3">
                    <span className={cn("label", pack.uzumUrl ? "text-ink" : "text-muted")}>
                      {pack.uzumUrl ? copy.linked : copy.missing}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusChip tone={pack.hidden ? "warn" : "ok"}>{pack.hidden ? copy.hidden : copy.live}</StatusChip>
                      {pack.featured && <StatusChip tone="accent">{copy.featured}</StatusChip>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {!pack.hidden && (
                        <IconLink href={href(`/pack/${pack.slug}`)} label={copy.openPack}>
                          <ExternalLink aria-hidden strokeWidth={1.5} className="size-3.5" />
                        </IconLink>
                      )}
                      {pack.uzumUrl && (
                        <>
                          <IconLink href={pack.uzumUrl} label={copy.openUzum} external>
                            <ExternalLink aria-hidden strokeWidth={1.5} className="size-3.5" />
                          </IconLink>
                          <button
                            type="button"
                            onClick={() => copyLink(pack)}
                            aria-label={copy.copyLink}
                            className="grid size-9 place-items-center border border-line-strong text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                          >
                            {copied === pack.id ? (
                              <Check aria-hidden strokeWidth={1.5} className="size-3.5" />
                            ) : (
                              <Copy aria-hidden strokeWidth={1.5} className="size-3.5" />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="sr-only" aria-live="polite">
        {copied ? copy.copied : ""}
      </p>
    </div>
  );
}

function StatusChip({
  children,
  tone,
}: {
  children: string;
  tone: "ok" | "warn" | "accent";
}) {
  return (
    <span
      className={cn(
        "label border px-1.5 py-0.5 text-[0.625rem]",
        tone === "ok" && "border-line text-ink",
        tone === "warn" && "border-line-strong bg-card text-muted",
        tone === "accent" && "border-accent text-accent",
      )}
    >
      {children}
    </span>
  );
}

function IconLink({
  href,
  label,
  children,
  external = false,
}: {
  href: string;
  label: string;
  children: ReactNode;
  external?: boolean;
}) {
  const className =
    "grid size-9 place-items-center border border-line-strong text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper";
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} aria-label={label} className={className}>
      {children}
    </Link>
  );
}
