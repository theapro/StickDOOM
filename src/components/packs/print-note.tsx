import type { Dictionary } from "@/i18n/dictionaries";
import { format } from "@/i18n/format";
import type { PackKind } from "@/lib/types";
import { cn } from "@/lib/cn";

/** Sets expectations: on-screen previews are enlarged; says what the real items are printed on. */
export function PrintNote({
  material,
  kind,
  t,
  className,
}: {
  material: string;
  kind: PackKind;
  t: Pick<Dictionary, "print" | "kinds">;
  className?: string;
}) {
  return (
    <p className={cn("leading-relaxed text-muted", className)}>
      <span className="label mr-2 text-ink">{t.print.label}</span>
      {format(t.kinds[kind].print, { material })}
    </p>
  );
}
