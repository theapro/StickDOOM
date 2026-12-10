"use client";

import { useState } from "react";
import { StudioField, studioInputClass } from "@/components/studio/studio-field";
import { buttonClasses } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { addReadings, parseReadings, useBackOffsets, writeOffsets, type OffsetState } from "@/lib/print/offset-store";
import { downloadBlob } from "@/lib/print/sheet-raster";
import type { AlignmentCard } from "@/lib/print/sheet-pdf";
import type { PageSize } from "@/lib/print/sheet";

export interface AlignmentLayout {
  page: PageSize;
  front: AlignmentCard[];
  back: AlignmentCard[];
}

export function PrintAlignment({ count, layout }: { count: number; layout: AlignmentLayout | null }) {
  const { t } = useI18n();
  const copy = t.studio.printSheet.alignment;
  const state = useBackOffsets();
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (next: OffsetState) => writeOffsets(next);

  const downloadTest = async () => {
    if (!layout) return;
    setBusy(true);
    try {
      const { buildAlignmentTestPdf } = await import("@/lib/print/sheet-pdf");
      const bytes = await buildAlignmentTestPdf(layout);
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), "stickdoom-alignment-test.pdf");
    } finally {
      setBusy(false);
    }
  };

  const addResults = () => {
    const readings = parseReadings(text);
    if (readings.size === 0) {
      setMessage(copy.none);
      return;
    }
    update(addReadings(state, readings));
    setMessage(format(copy.added, { count: readings.size }));
    setText("");
  };

  const hasAny = state.x !== "" || state.y !== "" || Object.keys(state.cards).length > 0;

  return (
    <section className="mt-10 border border-line p-6 sm:p-8" aria-labelledby="alignment-title">
      <h2 id="alignment-title" className="font-display text-xl font-medium tracking-[-0.02em] sm:text-2xl">
        {copy.title}
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{copy.lead}</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div>
          <ol className="grid gap-3 text-sm leading-relaxed">
            {copy.steps.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="label mt-0.5 text-accent tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={!layout || busy}
            onClick={downloadTest}
            className={`${buttonClasses({ variant: "secondary", size: "sm" })} mt-6 disabled:opacity-40`}
          >
            {copy.downloadTest}
          </button>

          <div className="mt-8 grid gap-3">
            <StudioField label={copy.readings}>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={copy.readingsPlaceholder}
                rows={3}
                className="w-full border border-line-strong bg-transparent p-3 text-sm tabular-nums focus:outline-none focus-visible:border-accent"
              />
            </StudioField>
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" onClick={addResults} className={buttonClasses({ variant: "primary", size: "sm" })}>
                {copy.add}
              </button>
              {message && (
                <p role="status" className="text-sm text-muted">
                  {message}
                </p>
              )}
            </div>
          </div>
        </div>

        <div>
          <div className="grid gap-6 sm:grid-cols-2">
            <StudioField label={copy.globalX}>
              <input
                type="text"
                inputMode="decimal"
                value={state.x}
                onChange={(event) => update({ ...state, x: event.target.value })}
                className={studioInputClass}
              />
            </StudioField>
            <StudioField label={copy.globalY}>
              <input
                type="text"
                inputMode="decimal"
                value={state.y}
                onChange={(event) => update({ ...state, y: event.target.value })}
                className={studioInputClass}
              />
            </StudioField>
          </div>

          {count > 0 && (
            <details className="mt-6 border-t border-line pt-4">
              <summary className="label cursor-pointer text-muted">{copy.perCard}</summary>
              <div className="mt-4 grid gap-4">
                {Array.from({ length: count }, (_, i) => i + 1).map((n) => {
                  const value = state.cards[String(n)] ?? { x: "", y: "" };
                  const set = (patch: Partial<typeof value>) =>
                    update({ ...state, cards: { ...state.cards, [String(n)]: { ...value, ...patch } } });
                  return (
                    <div key={n} className="grid grid-cols-[5.5rem_1fr_1fr] items-end gap-4">
                      <span className="label pb-3 text-muted">{format(copy.card, { n })}</span>
                      <input
                        aria-label={`${format(copy.card, { n })} X`}
                        type="text"
                        inputMode="decimal"
                        placeholder="X"
                        value={value.x}
                        onChange={(event) => set({ x: event.target.value })}
                        className={studioInputClass}
                      />
                      <input
                        aria-label={`${format(copy.card, { n })} Y`}
                        type="text"
                        inputMode="decimal"
                        placeholder="Y"
                        value={value.y}
                        onChange={(event) => set({ y: event.target.value })}
                        className={studioInputClass}
                      />
                    </div>
                  );
                })}
              </div>
            </details>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-muted">{copy.note}</p>
            <button
              type="button"
              disabled={!hasAny}
              onClick={() => {
                update({ x: "", y: "", cards: {} });
                setMessage(null);
              }}
              className="label text-muted underline-offset-4 hover:text-ink hover:underline disabled:opacity-40"
            >
              {copy.reset}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
