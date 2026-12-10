import { cn } from "@/lib/cn";

/** Mono index row that opens every section: "[01] Collection ———— meta". */
export function SectionHead({
  index,
  label,
  meta,
  className,
}: {
  index: string;
  label: string;
  meta?: string;
  className?: string;
}) {
  return (
    <div className={cn("label flex items-center gap-3 text-muted sm:gap-4", className)}>
      <span className="shrink-0 text-ink">[{index}]</span>
      <span className="shrink-0">{label}</span>
      <span aria-hidden className="h-px min-w-4 flex-1 bg-line" />
      {meta && <span className="min-w-0 truncate text-right">{meta}</span>}
    </div>
  );
}
