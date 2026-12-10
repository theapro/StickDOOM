"use client";

import { useMemo, useState } from "react";
import { StudioField, StudioStat, studioInputClass } from "@/components/studio/studio-field";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { pixelsForCm } from "@/lib/print-math";

export function CutGuide() {
  const { t } = useI18n();
  const copy = t.studio.cut;
  const [widthCm, setWidthCm] = useState("3.5");
  const [heightCm, setHeightCm] = useState("3.5");
  const [bleedMm, setBleedMm] = useState("2");
  const [safeMm, setSafeMm] = useState("2");
  const [radiusMm, setRadiusMm] = useState("2.5");
  const [dpi, setDpi] = useState("300");

  const result = useMemo(() => {
    const w = Number(widthCm) || 0;
    const h = Number(heightCm) || 0;
    const bleed = Math.max(0, Number(bleedMm) || 0);
    const safe = Math.max(0, Number(safeMm) || 0);
    const radius = Math.max(0, Number(radiusMm) || 0);
    const targetDpi = Number(dpi) || 300;

    const bleedCm = bleed / 10;
    const fileW = w + bleedCm * 2;
    const fileH = h + bleedCm * 2;
    const pxW = pixelsForCm(fileW, targetDpi);
    const pxH = pixelsForCm(fileH, targetDpi);
    const radiusPx = Math.round(pixelsForCm(radius / 10, targetDpi));
    // Catalog stores radius as a fraction of sticker width.
    const radiusFraction = w > 0 ? radius / 10 / w : 0;

    return { w, h, bleed, safe, radius, fileW, fileH, pxW, pxH, radiusPx, radiusFraction, targetDpi };
  }, [widthCm, heightCm, bleedMm, safeMm, radiusMm, dpi]);

  const previewMax = 280;
  const scale =
    result.fileW > 0 && result.fileH > 0
      ? Math.min(previewMax / result.fileW, previewMax / result.fileH)
      : 1;
  const fileWpx = result.fileW * scale;
  const fileHpx = result.fileH * scale;
  const trimWpx = result.w * scale;
  const trimHpx = result.h * scale;
  const bleedPx = (result.bleed / 10) * scale;
  const safeInset = (result.safe / 10) * scale;
  const radiusPreview = Math.min((result.radius / 10) * scale, trimWpx / 2, trimHpx / 2);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      <form className="grid gap-6 border border-line p-6 sm:p-8" onSubmit={(event) => event.preventDefault()}>
        <div className="grid gap-6 sm:grid-cols-2">
          <StudioField label={copy.trimWidth}>
            <input type="number" min={0.1} step={0.1} value={widthCm} onChange={(e) => setWidthCm(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.trimHeight}>
            <input type="number" min={0.1} step={0.1} value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.bleed}>
            <input type="number" min={0} step={0.5} value={bleedMm} onChange={(e) => setBleedMm(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.safe}>
            <input type="number" min={0} step={0.5} value={safeMm} onChange={(e) => setSafeMm(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.radius}>
            <input type="number" min={0} step={0.1} value={radiusMm} onChange={(e) => setRadiusMm(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.dpi}>
            <input type="number" min={72} step={1} value={dpi} onChange={(e) => setDpi(e.target.value)} className={studioInputClass} />
          </StudioField>
        </div>
        <p className="text-sm leading-relaxed text-muted">{copy.formHint}</p>
      </form>

      <div className="border border-line bg-card p-6 sm:p-8">
        <p className="label text-muted">{copy.preview}</p>
        <div className="mt-6 grid place-items-center py-4">
          <div className="relative" style={{ width: fileWpx, height: fileHpx }}>
            {/* Bleed area */}
            <div className="absolute inset-0 bg-accent/15 outline outline-1 outline-accent/40" />
            {/* Trim */}
            <div
              className="absolute bg-paper outline outline-1 outline-ink"
              style={{
                left: bleedPx,
                top: bleedPx,
                width: trimWpx,
                height: trimHpx,
                borderRadius: radiusPreview,
              }}
            />
            {/* Safe zone */}
            <div
              className="absolute border border-dashed border-ink/35"
              style={{
                left: bleedPx + safeInset,
                top: bleedPx + safeInset,
                width: Math.max(0, trimWpx - safeInset * 2),
                height: Math.max(0, trimHpx - safeInset * 2),
                borderRadius: Math.max(0, radiusPreview - safeInset),
              }}
            />
          </div>
        </div>

        <ul className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 bg-accent/40 outline outline-1 outline-accent/50" />
            {copy.legendBleed}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 bg-paper outline outline-1 outline-ink" />
            {copy.legendTrim}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 border border-dashed border-ink/50" />
            {copy.legendSafe}
          </li>
        </ul>

        <dl className="mt-8 grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
          <StudioStat
            label={copy.fileSize}
            value={`${result.fileW.toFixed(2)} × ${result.fileH.toFixed(2)} cm`}
          />
          <StudioStat label={copy.filePixels} value={`${result.pxW} × ${result.pxH} px`} />
          <StudioStat label={copy.radiusPx} value={`${result.radiusPx} px`} />
          <StudioStat
            label={copy.radiusFraction}
            value={format(copy.fractionValue, {
              value: result.radiusFraction.toFixed(3),
            })}
          />
        </dl>
        <p className="mt-8 text-sm leading-relaxed text-muted">{copy.hint}</p>
      </div>
    </div>
  );
}
