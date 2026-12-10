import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { SectionHead } from "@/components/ui/section-head";

export function StudioShell({
  index,
  label,
  meta,
  title,
  lead,
  backHref,
  backLabel,
  children,
}: {
  index: string;
  label: string;
  meta?: string;
  title: string;
  lead: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="shell pb-24 pt-6 md:pb-32 md:pt-10">
      <SectionHead index={index} label={label} meta={meta} />
      {backHref && backLabel && (
        <Link
          href={backHref}
          className="label mt-6 inline-flex items-center gap-2 text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft aria-hidden strokeWidth={1.5} className="size-3.5" />
          {backLabel}
        </Link>
      )}
      <h1 className="type-h1 mt-5 text-[clamp(2rem,5vw,3.75rem)]">{title}</h1>
      <p className="type-lead mt-4 max-w-2xl text-muted">{lead}</p>
      <div className="mt-10 md:mt-14">{children}</div>
    </div>
  );
}
