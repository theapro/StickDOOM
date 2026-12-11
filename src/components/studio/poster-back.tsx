"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StudioField, studioInputClass } from "@/components/studio/studio-field";
import { buttonClasses } from "@/components/ui/button";
import {
  posterBackDefaults,
  type PosterBackContent,
  type PosterBackFonts,
  type PosterBackStyle,
} from "@/config/poster-back";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { canvasToBlob, imageBlobToPdf, slug } from "@/lib/poster-back/export";
import { drawPosterBack } from "@/lib/poster-back/render";
import { downloadBlob } from "@/lib/print/sheet-raster";

type Kind = "pdf" | "png" | "jpeg";

const PREVIEW_DPI = 110;
const PRINT_DPI = 300;

/** "SDPS-03 / Name" per line → code + title (split on the first slash). */
function parseBatch(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf("/");
      return at === -1
        ? { code: "", title: line }
        : { code: line.slice(0, at).trim(), title: line.slice(at + 1).trim() };
    });
}

export function PosterBack({ fonts }: { fonts: PosterBackFonts }) {
  const { t } = useI18n();
  const copy = t.studio.posterBack;

  const [content, setContent] = useState<PosterBackContent>({
    code: posterBackDefaults.code,
    title: posterBackDefaults.title,
    note: posterBackDefaults.note,
    credit: posterBackDefaults.credit,
    website: posterBackDefaults.website,
    instagram: posterBackDefaults.instagram,
    telegram: posterBackDefaults.telegram,
    email: posterBackDefaults.email,
    qrUrl: posterBackDefaults.qrUrl,
  });
  const [style, setStyle] = useState<PosterBackStyle>({
    ink: posterBackDefaults.ink,
    background: posterBackDefaults.background,
  });
  const [batch, setBatch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const previewRef = useRef<HTMLCanvasElement>(null);

  const set = (key: keyof PosterBackContent) => (value: string) => setContent((current) => ({ ...current, [key]: value }));

  // Preview: render offscreen, then copy, so the visible canvas never flashes blank.
  useEffect(() => {
    const target = previewRef.current;
    if (!target) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const work = document.createElement("canvas");
        await drawPosterBack(work, content, style, fonts, PREVIEW_DPI);
        if (cancelled) return;
        target.width = work.width;
        target.height = work.height;
        target.getContext("2d")?.drawImage(work, 0, 0);
      } catch {
        // Preview is best-effort; export reports its own errors.
      }
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [content, style, fonts]);

  const render = async (value: PosterBackContent, kind: "image/png" | "image/jpeg") => {
    const canvas = document.createElement("canvas");
    await drawPosterBack(canvas, value, style, fonts, PRINT_DPI);
    return canvasToBlob(canvas, kind);
  };

  const baseName = (value: PosterBackContent) => `stickdoom-poster-back-${slug(`${value.code} ${value.title}`) || "poster"}`;

  const exportAs = async (kind: Kind) => {
    setBusy(kind);
    setError(false);
    try {
      if (kind === "pdf") {
        const bytes = await imageBlobToPdf(await render(content, "image/png"));
        downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${baseName(content)}.pdf`);
      } else {
        const blob = await render(content, kind === "png" ? "image/png" : "image/jpeg");
        downloadBlob(blob, `${baseName(content)}.${kind === "png" ? "png" : "jpg"}`);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  const batchItems = useMemo(() => parseBatch(batch), [batch]);

  const exportBatch = async () => {
    setBusy("batch");
    setError(false);
    try {
      for (let i = 0; i < batchItems.length; i++) {
        const value = { ...content, ...batchItems[i] };
        if (i > 0) await new Promise((resolve) => setTimeout(resolve, 250));
        downloadBlob(await render(value, "image/png"), `${baseName(value)}.png`);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  const text = (key: keyof PosterBackContent, label: string, className?: string) => (
    <StudioField label={label} className={className}>
      <input
        type="text"
        value={content[key]}
        onChange={(event) => set(key)(event.target.value)}
        className={studioInputClass}
      />
    </StudioField>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
      <form className="grid gap-8 border border-line p-6 sm:p-8" onSubmit={(event) => event.preventDefault()}>
        <div className="grid gap-6 sm:grid-cols-[minmax(0,0.45fr)_minmax(0,1fr)]">
          {text("code", copy.code)}
          {text("title", copy.name)}
        </div>
        {text("note", copy.note)}
        {text("credit", copy.credit)}

        <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <p className="label text-muted sm:col-span-2">{copy.contacts}</p>
          {text("website", copy.website)}
          {text("instagram", copy.instagram)}
          {text("telegram", copy.telegram)}
          {text("email", copy.email)}
          {text("qrUrl", copy.qrUrl, "sm:col-span-2")}
        </div>

        <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <StudioField label={copy.ink}>
            <input
              type="color"
              value={style.ink}
              onChange={(event) => setStyle((current) => ({ ...current, ink: event.target.value }))}
              className="h-12 w-20 cursor-pointer border border-line-strong bg-transparent p-1"
            />
          </StudioField>
          <StudioField label={copy.background}>
            <input
              type="color"
              value={style.background}
              onChange={(event) => setStyle((current) => ({ ...current, background: event.target.value }))}
              className="h-12 w-20 cursor-pointer border border-line-strong bg-transparent p-1"
            />
          </StudioField>
        </div>

        <div className="grid gap-3 border-t border-line pt-6">
          <StudioField label={copy.batchLabel}>
            <textarea
              value={batch}
              onChange={(event) => setBatch(event.target.value)}
              placeholder={copy.batchPlaceholder}
              rows={4}
              className="w-full border border-line-strong bg-transparent p-3 text-sm focus:outline-none focus-visible:border-accent"
            />
          </StudioField>
          <p className="text-xs leading-relaxed text-muted">{copy.batchHint}</p>
          <button
            type="button"
            disabled={batchItems.length === 0 || busy !== null}
            onClick={exportBatch}
            className={`${buttonClasses({ variant: "secondary", size: "sm" })} w-fit disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {format(copy.batchButton, { count: batchItems.length })}
          </button>
        </div>
      </form>

      <div className="border border-line bg-card p-6 sm:p-8">
        <p className="label text-muted">{copy.preview}</p>
        <div className="mt-6">
          <canvas
            ref={previewRef}
            aria-label={copy.preview}
            className="mx-auto block h-auto w-full max-w-md border border-line-strong"
            style={{ aspectRatio: "210 / 297" }}
          />
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          {(["pdf", "png", "jpeg"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              disabled={busy !== null}
              onClick={() => exportAs(kind)}
              className={`${buttonClasses({ variant: kind === "pdf" ? "primary" : "secondary", size: "sm" })} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {kind === "pdf" ? copy.downloadPdf : kind === "png" ? copy.downloadPng : copy.downloadJpg}
            </button>
          ))}
        </div>
        {busy && (
          <p role="status" className="mt-4 text-sm text-muted">
            {copy.exporting}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-accent">
            {copy.exportError}
          </p>
        )}
        <p className="mt-6 text-sm leading-relaxed text-muted">{copy.hint}</p>
      </div>
    </div>
  );
}
