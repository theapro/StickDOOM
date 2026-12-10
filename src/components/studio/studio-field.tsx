import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function StudioField({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("grid gap-2", className)}>
      <span className="label text-muted">{label}</span>
      {children}
    </label>
  );
}

export const studioInputClass =
  "h-12 w-full border-b border-ink bg-transparent text-lg tabular-nums focus:outline-none focus-visible:border-accent";

export function StudioStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label text-muted">{label}</dt>
      <dd className="mt-2 text-lg tabular-nums">{value}</dd>
    </div>
  );
}
