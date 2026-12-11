import Link from "next/link";
import { ArrowRight, ClipboardList, Calculator, Frame, ScanSearch, LayoutGrid, Printer, Scissors } from "lucide-react";
import { StudioShell } from "@/components/studio/studio-shell";
import type { Dictionary } from "@/i18n/dictionaries";

const tools = [
  {
    key: "posterBack" as const,
    href: "/studio/poster-back",
    icon: Frame,
  },
  {
    key: "printSheet" as const,
    href: "/studio/print-sheet",
    icon: Printer,
  },
  {
    key: "printCheck" as const,
    href: "/studio/print-check",
    icon: ScanSearch,
  },
  {
    key: "sheet" as const,
    href: "/studio/sheet",
    icon: LayoutGrid,
  },
  {
    key: "cut" as const,
    href: "/studio/cut",
    icon: Scissors,
  },
  {
    key: "catalog" as const,
    href: "/studio/catalog",
    icon: ClipboardList,
  },
  {
    key: "pricing" as const,
    href: "/studio/pricing",
    icon: Calculator,
  },
];

export function StudioHub({
  t,
  href,
}: {
  t: Dictionary;
  href: (path: string) => string;
}) {
  const copy = t.studio;
  return (
    <StudioShell index="01" label={copy.kicker} title={copy.heading} lead={copy.lead}>
      <ul className="grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-3">
        {tools.map((tool) => {
          const words = copy.tools[tool.key];
          const Icon = tool.icon;
          return (
            <li key={tool.key} className="bg-paper">
              <Link
                href={href(tool.href)}
                className="group flex h-full flex-col gap-8 p-6 transition-colors hover:bg-card sm:p-8"
              >
                <span className="flex items-center justify-between gap-4">
                  <span className="grid size-11 place-items-center border border-line-strong text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-paper">
                    <Icon aria-hidden strokeWidth={1.5} className="size-5" />
                  </span>
                  <ArrowRight
                    aria-hidden
                    strokeWidth={1.5}
                    className="size-4 text-muted transition-transform duration-300 ease-out-expo group-hover:translate-x-1 group-hover:text-ink"
                  />
                </span>
                <span>
                  <span className="font-display text-xl font-medium tracking-[-0.02em] sm:text-2xl">{words.title}</span>
                  <span className="mt-3 block text-sm leading-relaxed text-muted">{words.lead}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </StudioShell>
  );
}
