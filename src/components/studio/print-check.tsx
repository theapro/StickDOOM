"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { StudioField, StudioStat, studioInputClass } from "@/components/studio/studio-field";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { dpiForSize, pixelsForCm, verdictForDpi } from "@/lib/print-math";

type ImageInfo = {
  url: string;
  name: string;
  width: number;
  height: number;
};

export function PrintCheck() {
  const { t } = useI18n();
  const copy = t.studio.printCheck;
  const inputId = useId();
  const [image, setImage] = useState<ImageInfo | null>(null);
  const [printW, setPrintW] = useState("3.5");
  const [printH, setPrintH] = useState("3.5");
  const [targetDpi, setTargetDpi] = useState("300");

  useEffect(() => {
    return () => {
      if (image?.url.startsWith("blob:")) URL.revokeObjectURL(image.url);
    };
  }, [image]);

  const loadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const probe = new window.Image();
    probe.onload = () => {
      setImage((prev) => {
        if (prev?.url.startsWith("blob:")) URL.revokeObjectURL(prev.url);
        return { url, name: file.name, width: probe.naturalWidth, height: probe.naturalHeight };
      });
    };
    probe.onerror = () => URL.revokeObjectURL(url);
    probe.src = url;
  };

  const clear = () => {
    setImage((prev) => {
      if (prev?.url.startsWith("blob:")) URL.revokeObjectURL(prev.url);
      return null;
    });
  };

  const result = useMemo(() => {
    const wCm = Number(printW) || 0;
    const hCm = Number(printH) || 0;
    const dpi = Number(targetDpi) || 300;
    if (!image || wCm <= 0 || hCm <= 0) return null;

    const dpiX = dpiForSize(image.width, wCm);
    const dpiY = dpiForSize(image.height, hCm);
    const effective = Math.min(dpiX, dpiY);
    const needW = pixelsForCm(wCm, dpi);
    const needH = pixelsForCm(hCm, dpi);
    const verdict = verdictForDpi(effective);

    return {
      dpiX,
      dpiY,
      effective,
      needW,
      needH,
      verdict,
      enough: image.width >= needW && image.height >= needH,
    };
  }, [image, printW, printH, targetDpi]);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
      <div className="grid gap-6 border border-line p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <label className={cn(buttonClasses({ variant: "secondary", size: "sm" }), "cursor-pointer")}>
            <ImagePlus aria-hidden className="size-3.5" strokeWidth={1.75} />
            {copy.upload}
            <input
              id={inputId}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) loadFile(file);
                event.target.value = "";
              }}
            />
          </label>
          {image && (
            <button type="button" onClick={clear} className={buttonClasses({ variant: "quiet", size: "sm" })}>
              <Trash2 aria-hidden className="size-3.5" strokeWidth={1.75} />
              {copy.clear}
            </button>
          )}
        </div>

        <div className="grid aspect-square place-items-center overflow-hidden border border-dashed border-line-strong bg-card">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview
            <img src={image.url} alt="" className="max-h-full max-w-full object-contain" />
          ) : (
            <p className="max-w-[16rem] px-6 text-center text-sm text-muted">{copy.empty}</p>
          )}
        </div>

        {image && (
          <p className="text-sm text-muted">
            {format(copy.fileMeta, {
              name: image.name,
              width: image.width,
              height: image.height,
            })}
          </p>
        )}

        <div className="grid gap-6 sm:grid-cols-3">
          <StudioField label={copy.printWidth}>
            <input type="number" min={0.1} step={0.1} value={printW} onChange={(e) => setPrintW(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.printHeight}>
            <input type="number" min={0.1} step={0.1} value={printH} onChange={(e) => setPrintH(e.target.value)} className={studioInputClass} />
          </StudioField>
          <StudioField label={copy.targetDpi}>
            <input type="number" min={72} step={1} value={targetDpi} onChange={(e) => setTargetDpi(e.target.value)} className={studioInputClass} />
          </StudioField>
        </div>
      </div>

      <div className="border border-line bg-card p-6 sm:p-8">
        {!result ? (
          <p className="text-sm leading-relaxed text-muted">{copy.waiting}</p>
        ) : (
          <>
            <p className="label text-muted">{copy.verdictLabel}</p>
            <p
              className={cn(
                "mt-4 font-display text-[clamp(2rem,6vw,3.25rem)] font-medium tracking-[-0.03em]",
                result.verdict === "ready" && "text-ink",
                result.verdict === "ok" && "text-ink",
                result.verdict === "low" && "text-[#9a6700]",
                result.verdict === "poor" && "text-accent",
              )}
            >
              {copy.verdicts[result.verdict]}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{copy.verdictHints[result.verdict]}</p>

            <dl className="mt-8 grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
              <StudioStat label={copy.effectiveDpi} value={`${Math.round(result.effective)} DPI`} />
              <StudioStat label={copy.neededPixels} value={`${result.needW} × ${result.needH} px`} />
              <StudioStat label={copy.axisDpi} value={`${Math.round(result.dpiX)} × ${Math.round(result.dpiY)}`} />
              <StudioStat label={copy.filePixels} value={`${image!.width} × ${image!.height} px`} />
            </dl>
          </>
        )}
        <p className="mt-8 text-sm leading-relaxed text-muted">{copy.hint}</p>
      </div>
    </div>
  );
}
