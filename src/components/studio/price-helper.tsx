"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";
import { formatPrice } from "@/lib/catalog";

const ROUND_OPTIONS = [1000, 5000, 10000] as const;

function roundUp(value: number, step: number) {
  if (value <= 0) return 0;
  return Math.ceil(value / step) * step;
}

export function PriceHelper() {
  const { t } = useI18n();
  const copy = t.studio.pricing;
  const unit = t.common.currency.UZS;
  const [cost, setCost] = useState("15000");
  const [markup, setMarkup] = useState("80");
  const [roundTo, setRoundTo] = useState<(typeof ROUND_OPTIONS)[number]>(5000);

  const result = useMemo(() => {
    const unitCost = Number(cost.replace(/\s/g, "").replace(",", ".")) || 0;
    const markupPct = Number(markup.replace(/\s/g, "").replace(",", ".")) || 0;
    const raw = unitCost * (1 + markupPct / 100);
    const shelf = roundUp(raw, roundTo);
    const profit = shelf - unitCost;
    const margin = shelf > 0 ? (profit / shelf) * 100 : 0;
    return { unitCost, shelf, profit, margin };
  }, [cost, markup, roundTo]);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      <form className="grid gap-6 border border-line p-6 sm:p-8" onSubmit={(event) => event.preventDefault()}>
        <label className="grid gap-2">
          <span className="label text-muted">{copy.cost}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={100}
            value={cost}
            onChange={(event) => setCost(event.target.value)}
            className="h-12 border-b border-ink bg-transparent text-lg tabular-nums focus:outline-none focus-visible:border-accent"
          />
        </label>

        <label className="grid gap-2">
          <span className="label text-muted">{copy.markup}</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step={1}
            value={markup}
            onChange={(event) => setMarkup(event.target.value)}
            className="h-12 border-b border-ink bg-transparent text-lg tabular-nums focus:outline-none focus-visible:border-accent"
          />
        </label>

        <fieldset className="grid gap-3">
          <legend className="label text-muted">{copy.roundTo}</legend>
          <div className="flex flex-wrap gap-2">
            {ROUND_OPTIONS.map((step) => {
              const active = roundTo === step;
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => setRoundTo(step)}
                  className={
                    active
                      ? "label h-9 border border-ink bg-ink px-3.5 text-paper"
                      : "label h-9 border border-line-strong px-3.5 text-ink hover:border-ink"
                  }
                >
                  {formatPrice(step, unit)}
                </button>
              );
            })}
          </div>
        </fieldset>
      </form>

      <div className="border border-line bg-card p-6 sm:p-8">
        <p className="label text-muted">{copy.result}</p>
        <p className="mt-4 font-display text-[clamp(2.5rem,8vw,4.5rem)] font-medium tracking-[-0.04em] tabular-nums">
          {formatPrice(result.shelf, unit)}
        </p>
        <dl className="mt-8 grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
          <div>
            <dt className="label text-muted">{copy.profit}</dt>
            <dd className="mt-2 text-lg tabular-nums">{formatPrice(Math.max(0, Math.round(result.profit)), unit)}</dd>
          </div>
          <div>
            <dt className="label text-muted">{copy.margin}</dt>
            <dd className="mt-2 text-lg tabular-nums">{`${result.margin.toFixed(1)}%`}</dd>
          </div>
        </dl>
        <p className="mt-8 text-sm leading-relaxed text-muted">{copy.hint}</p>
      </div>
    </div>
  );
}
