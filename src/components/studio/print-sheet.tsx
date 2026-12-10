"use client";

import { useEffect, useId, useMemo, useState, type DragEvent } from "react";
import { PrintAlignment, type AlignmentLayout } from "@/components/studio/print-alignment";
import { StudioField, StudioStat, studioInputClass } from "@/components/studio/studio-field";
import { buttonClasses } from "@/components/ui/button";
import { printSpec, printPages, sheetDefaults, type PrintSpec } from "@/config/print";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { checkArtwork, type ArtworkCheck, type ArtworkIssue } from "@/lib/artwork/validate";
import { composeA4, composeFourR, type Composed, type Faces } from "@/lib/print/compose";
import { prepareFace } from "@/lib/print/face";
import { fourRLayout } from "@/lib/print/four-r";
import { toCorrection, useBackOffsets } from "@/lib/print/offset-store";
import { downloadBlob } from "@/lib/print/sheet-raster";
import {
  coverRect,
  markPieces,
  sheetLayout,
  targetOf,
  type FitMode,
  type PreparedFace,
  type RenderSheet,
  type Side,
} from "@/lib/print/sheet";

const DEFAULT_BACK = { url: "/print/default-back.jpg", name: "stickdoom-default-back.jpg" };

type Mode = "a4" | "fourR";
type Kind = "pdf" | "png" | "jpeg";

const clampNumber = (value: string, fallback: number, min: number, max: number) => {
  const number = Number.parseFloat(value.replace(",", "."));
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

/* ------------------------------------------------------------------ */
/* Artwork preparation                                                 */
/* ------------------------------------------------------------------ */

interface FaceResult {
  key: string;
  check: ArtworkCheck;
  face: PreparedFace | null;
}

/** Validates and prepares one uploaded file; re-runs (debounced) when the card size or bleed changes. */
function useFace(file: File | null, side: Side, spec: PrintSpec, fit: FitMode) {
  const target = useMemo(() => targetOf(spec), [spec]);
  const key = file
    ? [file.name, file.size, file.lastModified, target.widthMm, target.heightMm, target.bleedMm, side, fit].join("|")
    : null;
  const [result, setResult] = useState<FaceResult | null>(null);

  useEffect(() => {
    if (!file || !key) return;
    let cancelled = false;
    let created: PreparedFace | null = null;

    const timer = window.setTimeout(async () => {
      try {
        const check = await checkArtwork(file, target, spec, fit);
        const face = check.errors.length === 0 ? await prepareFace(file, side, target, spec.targetDpi, fit) : null;
        if (cancelled) {
          if (face) URL.revokeObjectURL(face.url);
          return;
        }
        created = face;
        setResult({ key, check, face });
      } catch {
        if (!cancelled) {
          setResult({
            key,
            face: null,
            check: { width: 0, height: 0, dpi: 0, hasBleed: false, isA4: false, errors: [{ code: "decode" }], warnings: [] },
          });
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (created) URL.revokeObjectURL(created.url);
    };
  }, [file, key, target, spec, side, fit]);

  const current = result && key && result.key === key ? result : null;
  return { check: current?.check ?? null, face: current?.face ?? null, loading: Boolean(file) && !current };
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={
            value === option.id
              ? "label h-9 border border-ink bg-ink px-3.5 text-paper"
              : "label h-9 border border-line-strong px-3.5 text-ink hover:border-ink"
          }
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function DropSlot({
  label,
  file,
  onFile,
  check,
  loading,
  rotated,
  note,
}: {
  note?: string;
  label: string;
  file: File | null;
  onFile: (file: File | null) => void;
  check: ArtworkCheck | null;
  loading: boolean;
  rotated: boolean;
}) {
  const { t } = useI18n();
  const copy = t.studio.printSheet;
  const [over, setOver] = useState(false);

  const describe = (issue: ArtworkIssue) =>
    format(copy.issues[issue.code], { max: sheetDefaults.maxFileMb, ...issue.values });

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setOver(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) onFile(dropped);
  };

  return (
    <div className="grid gap-3">
      <p className="label text-muted">{label}</p>
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn(
          "grid min-h-24 cursor-pointer place-items-center border border-dashed p-4 text-center text-sm transition-colors focus-within:border-accent",
          over ? "border-ink bg-card" : "border-line-strong hover:border-ink",
        )}
      >
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          data-slot={label}
          onChange={(event) => {
            const picked = event.target.files?.[0] ?? null;
            if (picked) onFile(picked);
            event.target.value = "";
          }}
        />
        {file ? (
          <span className="break-all font-medium">{file.name}</span>
        ) : (
          <span className="grid gap-1">
            <span>{copy.choose}</span>
            <span className="text-xs text-muted">{format(copy.formatsHint, { max: sheetDefaults.maxFileMb })}</span>
          </span>
        )}
      </label>

      {file && (
        <div className="grid gap-2 text-sm">
          {note && <p className="text-muted">{note}</p>}
          {loading && <p className="text-muted">{copy.preparing}</p>}
          {check && check.width > 0 && (
            <p className="tabular-nums text-muted">
              {format(copy.fileMeta, { width: check.width, height: check.height, dpi: check.dpi })}
            </p>
          )}
          {rotated && <p className="text-muted">{copy.rotated}</p>}
          {check?.errors.map((issue) => (
            <p key={issue.code} role="alert" className="text-accent">
              {describe(issue)}
            </p>
          ))}
          {check?.warnings.map((issue) => (
            <p key={issue.code} className="text-muted">
              {describe(issue)}
            </p>
          ))}
          <button
            type="button"
            onClick={() => onFile(null)}
            className="label w-fit text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            {copy.remove}
          </button>
        </div>
      )}
    </div>
  );
}

function SheetPreview({ sheet }: { sheet: RenderSheet }) {
  const clipBase = useId();
  const { widthMm, heightMm } = sheet.page;
  const pieces = markPieces(sheet.cropMarks, sheet.background);

  return (
    <svg
      viewBox={`0 0 ${widthMm} ${heightMm}`}
      role="img"
      aria-hidden
      className="mx-auto block h-auto w-full max-w-md border border-line-strong bg-white"
      style={{ aspectRatio: `${widthMm} / ${heightMm}` }}
    >
      {sheet.background && (
        <rect {...sheet.background.rect} fill={sheet.background.color} />
      )}
      {sheet.items.map((item, index) => {
        const { rect, face } = item;
        if (!face) {
          return (
            <rect
              key={index}
              {...rect}
              fill="#000"
              fillOpacity={0.05}
              stroke="#000"
              strokeOpacity={0.25}
              strokeWidth={0.2}
            />
          );
        }
        if (item.cover) {
          const fit = coverRect(face.width, face.height, rect);
          const id = `${clipBase}-${index}`;
          return (
            <g key={index}>
              <clipPath id={id}>
                <rect {...rect} />
              </clipPath>
              <image href={face.url} {...fit} preserveAspectRatio="none" clipPath={`url(#${id})`} />
            </g>
          );
        }
        return <image key={index} href={face.url} {...rect} preserveAspectRatio="none" />;
      })}
      {pieces.map((piece, index) => (
        <line
          key={index}
          x1={piece.seg.x1}
          y1={piece.seg.y1}
          x2={piece.seg.x2}
          y2={piece.seg.y2}
          stroke={piece.color}
          strokeWidth={0.25}
        />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Tool                                                                */
/* ------------------------------------------------------------------ */

export function PrintSheet() {
  const { t } = useI18n();
  const copy = t.studio.printSheet;

  const [mode, setMode] = useState<Mode>("a4");
  const [landscape, setLandscape] = useState(false);
  const [widthText, setWidthText] = useState(String(printSpec.trimWidthMm));
  const [heightText, setHeightText] = useState(String(printSpec.trimHeightMm));
  const [bleedText, setBleedText] = useState(String(printSpec.bleedMm));
  const [gapText, setGapText] = useState(String(sheetDefaults.gapMm));
  const [bandText, setBandText] = useState(String(sheetDefaults.bandMm));
  const [crop, setCrop] = useState(true);
  const [fit, setFit] = useState<FitMode>("stretch");
  const [background, setBackground] = useState("#ffffff");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [customBack, setCustomBack] = useState<File | null>(null);
  const [defaultBack, setDefaultBack] = useState<File | null>(null);
  const [useDefaultBack, setUseDefaultBack] = useState(true);
  const [previewSide, setPreviewSide] = useState<Side>("front");
  const [busy, setBusy] = useState<Kind | null>(null);
  const [error, setError] = useState(false);

  const offsets = useBackOffsets();
  const correction = useMemo(() => toCorrection(offsets), [offsets]);

  const widthMm = clampNumber(widthText, printSpec.trimWidthMm, 20, 200);
  const heightMm = clampNumber(heightText, printSpec.trimHeightMm, 20, 200);
  const bleedMm = clampNumber(bleedText, printSpec.bleedMm, 0, 10);
  const gapMm = clampNumber(gapText, sheetDefaults.gapMm, 0, 30);
  const bandMm = clampNumber(bandText, sheetDefaults.bandMm, 0, 40);

  const spec = useMemo<PrintSpec>(
    () => ({ ...printSpec, trimWidthMm: widthMm, trimHeightMm: heightMm, bleedMm }),
    [widthMm, heightMm, bleedMm],
  );

  // The brand back (QR, contacts) is the default; an uploaded back replaces it.
  useEffect(() => {
    let cancelled = false;
    fetch(DEFAULT_BACK.url)
      .then((response) => (response.ok ? response.blob() : Promise.reject(new Error("missing"))))
      .then((blob) => {
        if (!cancelled) setDefaultBack(new File([blob], DEFAULT_BACK.name, { type: blob.type || "image/jpeg" }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const backFile = customBack ?? (useDefaultBack ? defaultBack : null);
  const backIsDefault = !customBack && Boolean(backFile);

  const front = useFace(frontFile, "front", spec, fit);
  const back = useFace(backFile, "back", spec, fit);

  const faces: Faces = useMemo(() => ({ front: front.face, back: back.face }), [front.face, back.face]);

  const composed: Composed = useMemo(() => {
    const base = { spec, faces, correction, background, crop };
    return mode === "a4" ? composeA4({ ...base, gapMm, bandMm, landscape }) : composeFourR(base);
  }, [mode, spec, faces, correction, background, crop, gapMm, bandMm, landscape]);

  const alignmentLayout = useMemo<AlignmentLayout | null>(() => {
    if (mode === "a4") {
      const options = {
        page: landscape
          ? { widthMm: printPages.a4.heightMm, heightMm: printPages.a4.widthMm }
          : { widthMm: printPages.a4.widthMm, heightMm: printPages.a4.heightMm },
        gapMm,
        bandMm,
        crop: false,
        cropGapMm: sheetDefaults.cropGapMm,
      };
      const f = sheetLayout(spec, options, "front");
      const b = sheetLayout(spec, options, "back");
      if (f.cells.length === 0) return null;
      return {
        page: f.page,
        front: f.cells.map((cell) => ({ index: cell.index, rect: cell })),
        back: b.cells.map((cell) => ({ index: cell.index, rect: cell })),
      };
    }
    const f = fourRLayout(spec, "front", false);
    const b = fourRLayout(spec, "back", false);
    if (!f.fits) return null;
    const bigs = (items: typeof f.items) =>
      items.filter((item) => item.kind === "big").map((item) => ({ index: item.index, rect: item.rect }));
    return { page: f.page, front: bigs(f.items), back: bigs(b.items) };
  }, [mode, spec, landscape, gapMm, bandMm]);

  const side: Side = previewSide === "back" && composed.back ? "back" : "front";
  const shown = side === "back" && composed.back ? composed.back : composed.front;
  const ready = Boolean(front.face) && composed.fits;

  const setBackFile = (file: File | null) => {
    if (file) {
      setCustomBack(file);
      return;
    }
    // Removing an uploaded back falls back to the default; removing the default turns the back off.
    if (customBack) setCustomBack(null);
    else {
      setUseDefaultBack(false);
      setPreviewSide("front");
    }
  };

  const exportAs = async (kind: Kind) => {
    if (!ready) return;
    setBusy(kind);
    setError(false);
    try {
      const sheets = { front: composed.front, back: composed.back };
      if (kind === "pdf") {
        const { buildSheetPdf } = await import("@/lib/print/sheet-pdf");
        const bytes = await buildSheetPdf(sheets);
        downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), "stickdoom-print-sheet.pdf");
      } else {
        const { buildSheetImages, savePages } = await import("@/lib/print/sheet-raster");
        const images = await buildSheetImages(sheets, kind, spec.targetDpi);
        await savePages(images, kind, "stickdoom-print-sheet");
      }
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
        <form className="grid gap-8 border border-line p-6 sm:p-8" onSubmit={(event) => event.preventDefault()}>
          <fieldset className="grid gap-3">
            <legend className="label text-muted">{copy.formatLabel}</legend>
            <Segmented<Mode>
              value={mode}
              onChange={setMode}
              options={[
                { id: "a4", label: copy.formats.a4 },
                { id: "fourR", label: copy.formats.fourR },
              ]}
            />
          </fieldset>

          {mode === "a4" && (
            <fieldset className="grid gap-3">
              <legend className="label text-muted">{copy.orientationLabel}</legend>
              <Segmented<"portrait" | "landscape">
                value={landscape ? "landscape" : "portrait"}
                onChange={(value) => setLandscape(value === "landscape")}
                options={[
                  { id: "portrait", label: copy.portrait },
                  { id: "landscape", label: copy.landscape },
                ]}
              />
            </fieldset>
          )}

          <div className="grid gap-6 sm:grid-cols-2">
            <StudioField label={copy.cardWidth}>
              <input type="number" min={20} max={200} step={0.01} value={widthText} onChange={(e) => setWidthText(e.target.value)} className={studioInputClass} />
            </StudioField>
            <StudioField label={copy.cardHeight}>
              <input type="number" min={20} max={200} step={0.01} value={heightText} onChange={(e) => setHeightText(e.target.value)} className={studioInputClass} />
            </StudioField>
            <StudioField label={copy.bleed}>
              <input type="number" min={0} max={10} step={0.5} value={bleedText} onChange={(e) => setBleedText(e.target.value)} className={studioInputClass} />
            </StudioField>
            {mode === "a4" ? (
              <>
                <StudioField label={copy.gap}>
                  <input type="number" min={0} max={30} step={0.5} value={gapText} onChange={(e) => setGapText(e.target.value)} className={studioInputClass} />
                </StudioField>
                <StudioField label={copy.band}>
                  <input type="number" min={0} max={40} step={0.5} value={bandText} onChange={(e) => setBandText(e.target.value)} className={studioInputClass} />
                </StudioField>
              </>
            ) : null}
            <StudioField label={copy.background}>
              <input
                type="color"
                value={background}
                onChange={(event) => setBackground(event.target.value)}
                className="h-12 w-20 cursor-pointer border border-line-strong bg-transparent p-1"
              />
            </StudioField>
          </div>

          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={crop} onChange={(event) => setCrop(event.target.checked)} className="size-4 accent-ink" />
            {copy.crop}
          </label>

          <div className="grid gap-6 border-t border-line pt-6">
            <p className="label text-muted">{copy.artwork}</p>
            <fieldset className="grid gap-3">
              <legend className="label text-muted">{copy.fitLabel}</legend>
              <Segmented<FitMode>
                value={fit}
                onChange={setFit}
                options={[
                  { id: "stretch", label: copy.fits.stretch },
                  { id: "cover", label: copy.fits.cover },
                  { id: "contain", label: copy.fits.contain },
                ]}
              />
              <p className="text-xs leading-relaxed text-muted">{copy.fitHint}</p>
            </fieldset>
            <DropSlot
              label={copy.front}
              file={frontFile}
              onFile={setFrontFile}
              check={front.check}
              loading={front.loading}
              rotated={Boolean(front.face?.rotated)}
            />
            <DropSlot
              label={copy.back}
              file={backFile}
              onFile={setBackFile}
              check={back.check}
              loading={back.loading}
              rotated={Boolean(back.face?.rotated)}
              note={backIsDefault ? copy.defaultBack : undefined}
            />
            {!backFile && !useDefaultBack && (
              <button
                type="button"
                onClick={() => setUseDefaultBack(true)}
                className="label w-fit text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                {copy.restoreDefaultBack}
              </button>
            )}
          </div>
        </form>

        <div className="border border-line bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="label text-muted">{copy.previewLabel}</p>
            <div className="flex gap-2">
              {(["front", "back"] as const).map((id) => {
                const disabled = id === "back" && !composed.back;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    aria-pressed={side === id}
                    onClick={() => setPreviewSide(id)}
                    className={cn(
                      "label h-8 border px-3 disabled:cursor-not-allowed disabled:opacity-40",
                      side === id ? "border-ink bg-ink text-paper" : "border-line-strong hover:border-ink",
                    )}
                  >
                    {id === "front" ? copy.sideFront : copy.sideBack}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6">
            {composed.fits ? (
              <SheetPreview sheet={shown} />
            ) : (
              <p role="alert" className="border border-accent p-4 text-sm text-accent">
                {copy.noneFit}
              </p>
            )}
            {composed.fits && !frontFile && <p className="mt-4 text-center text-sm text-muted">{copy.emptyPreview}</p>}
          </div>

          <dl className="mt-8 grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
            <StudioStat
              label={copy.resultLabel}
              value={mode === "a4" ? format(copy.count, { count: composed.count }) : copy.fourRCount}
            />
            <StudioStat
              label={copy.formats[mode]}
              value={mode === "a4" ? format(copy.grid, { cols: composed.cols, rows: composed.rows }) : "101.6 × 152.4 mm"}
            />
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!ready || busy !== null}
              onClick={() => exportAs("pdf")}
              className={`${buttonClasses({ variant: "primary", size: "sm" })} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {copy.downloadPdf}
            </button>
            <button
              type="button"
              disabled={!ready || busy !== null}
              onClick={() => exportAs("png")}
              className={`${buttonClasses({ variant: "secondary", size: "sm" })} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {copy.downloadPng}
            </button>
            <button
              type="button"
              disabled={!ready || busy !== null}
              onClick={() => exportAs("jpeg")}
              className={`${buttonClasses({ variant: "secondary", size: "sm" })} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {copy.downloadJpg}
            </button>
          </div>
          {busy && <p role="status" className="mt-4 text-sm text-muted">{copy.exporting}</p>}
          {error && <p role="alert" className="mt-4 text-sm text-accent">{copy.exportError}</p>}
          <p className="mt-6 text-sm leading-relaxed text-muted">{copy.hint}</p>
        </div>
      </div>

      <PrintAlignment count={composed.count} layout={alignmentLayout} />
    </div>
  );
}
