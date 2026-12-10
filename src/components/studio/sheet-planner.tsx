"use client";

import { useMemo, useState } from "react";
import { StudioField, StudioStat, studioInputClass } from "@/components/studio/studio-field";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { fitOnSheet, PAPER_PRESETS } from "@/lib/print-math";

export function SheetPlanner() {
  const { t } = useI18n();
  const copy = t.studio.sheet;
  const [presetId, setPresetId] = useState("a4");
  const [sheetW, setSheetW] = useState("21");
  const [sheetH, setSheetH] = useState("29.7");
  const [itemW, setItemW] = useState("3.5");
  const [itemH, setItemH] = useState("3.5");
  const [gap, setGap] = useState("0.3");
  const [margin, setMargin] = useState("0.5");
  const [rotate, setRotate] = useState(false);

  const applyPreset = (id: string) => {
    setPresetId(id);
    if (id === "custom") return;
    const preset = PAPER_PRESETS.find((paper) => paper.id === id);
    if (!preset) return;
    setSheetW(String(preset.widthCm));
    setSheetH(String(preset.heightCm));
  };

  const layout = useMemo(() => {
    const w = Number(sheetW) || 0;
    const h = Number(sheetH) || 0;
    const iw = Number(itemW) || 0;
    const ih = Number(itemH) || 0;
    const g = Number(gap) || 0;
    const m = Number(margin) || 0;

    const portrait = fitOnSheet({
      sheetW: w,
      sheetH: h,
      itemW: rotate ? ih : iw,
      itemH: rotate ? iw : ih,
      gap: g,
      margin: m,
    });

    return { ...portrait, sheetW: w, sheetH: h, itemW: rotate ? ih : iw, itemH: rotate ? iw : ih, gap: g, margin: m };
  }, [sheetW, sheetH, itemW, itemH, gap, margin, rotate]);

  const cells = useMemo(
    () => Array.from({ length: layout.count }, (_, index) => index),
    [layout.count],
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      <form className="grid gap-6 border border-line p-6 sm:p-8" onSubmit={(event) => event.preventDefault()}>
        <fieldset className="grid gap-3">
          <legend className="label text-muted">{copy.paper}</legend>
          <div className="flex flex-wrap gap-2">
            {[...PAPER_PRESETS.map((paper) => paper.id), "custom"].map((id) => {
              const active = presetId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyPreset(id)}
                  className={
                    active
                      ? "label h-9 border border-ink bg-ink px-3.5 text-paper"
                      : "label h-9 border border-line-strong px-3.5 text-ink hover:border-ink"
                  }
                >
                  {copy.papers[id as keyof typeof copy.papers]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-6 sm:grid-cols-2">
          <StudioField label={copy.sheetWidth}>
            <input
              type="number"
              min={1}
              step={0.1}
              value={sheetW}
              onChange={(e) => {
                setPresetId("custom");
                setSheetW(e.target.value);
              }}
              className={studioInputClass}
            />
          </StudioField>
          <StudioField label={copy.sheetHeight}>
            <input
              type="number"
              min={1}
              step={0.1}
              value={sheetH}
              onChange={(e) => {
                setPresetId("custom");
                setSheetH(e.target.value);
              }}
              className={studioInputClass}
            />
          </StudioField>
          <StudioField label={copy.itemWidth}>
            <input type="number" min={0.1} step={0.1} value={itemW} onChange={(e) => setItemW(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.itemHeight}>
            <input type="number" min={0.1} step={0.1} value={itemH} onChange={(e) => setItemH(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.gap}>
            <input type="number" min={0} step={0.05} value={gap} onChange={(e) => setGap(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.margin}>
            <input type="number" min={0} step={0.05} value={margin} onChange={(e) => setMargin(e.target.value)} className={studioInputClass} />
          </StudioField>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={rotate}
            onChange={(event) => setRotate(event.target.checked)}
            className="size-4 accent-ink"
          />
          {copy.rotate}
        </label>
      </form>

      <div className="border border-line bg-card p-6 sm:p-8">
        <p className="label text-muted">{copy.result}</p>
        <p className="mt-4 font-display text-[clamp(2.5rem,8vw,4.5rem)] font-medium tracking-[-0.04em] tabular-nums">
          {format(copy.count, { count: layout.count })}
        </p>
        <p className="mt-2 text-sm text-muted">
          {format(copy.grid, { cols: layout.cols, rows: layout.rows })}
        </p>

        <div
          className="mt-8 mx-auto w-full max-w-sm border border-line-strong bg-paper p-[3%]"
          style={{ aspectRatio: `${Math.max(layout.sheetW, 1)} / ${Math.max(layout.sheetH, 1)}` }}
        >
          <div
            className="grid size-full"
            style={{
              gridTemplateColumns: layout.cols > 0 ? `repeat(${layout.cols}, 1fr)` : undefined,
              gridTemplateRows: layout.rows > 0 ? `repeat(${layout.rows}, 1fr)` : undefined,
              gap: layout.gap > 0 && layout.cols > 0 ? `${(layout.gap / Math.max(layout.sheetW, 1)) * 100}%` : undefined,
              padding: layout.margin > 0 ? `${(layout.margin / Math.max(layout.sheetH, 1)) * 100}% ${(layout.margin / Math.max(layout.sheetW, 1)) * 100}%` : undefined,
            }}
          >
            {cells.map((cell) => (
              <div
                key={cell}
                className={cn("border border-ink/30 bg-ink/[0.04]")}
                style={{
                  aspectRatio:
                    layout.itemW > 0 && layout.itemH > 0 ? `${layout.itemW} / ${layout.itemH}` : undefined,
                }}
              />
            ))}
            {layout.count === 0 && (
              <div className="col-span-full grid place-items-center text-center text-sm text-muted">{copy.noneFit}</div>
            )}
          </div>
        </div>

        <dl className="mt-8 grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
          <StudioStat label={copy.waste} value={`${layout.wastePct.toFixed(0)}%`} />
          <StudioStat
            label={copy.used}
            value={`${layout.usedW.toFixed(1)} × ${layout.usedH.toFixed(1)} cm`}
          />
        </dl>
        <p className="mt-8 text-sm leading-relaxed text-muted">{copy.hint}</p>
      </div>
    </div>
  );
}
