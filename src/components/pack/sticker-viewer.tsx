"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FlipHorizontal2, Maximize2, RotateCcw, X } from "lucide-react";
import { CropMarks } from "@/components/ui/crop-marks";
import { PrintNote } from "@/components/packs/print-note";
import { ProtectedImage } from "@/components/ui/protected-image";
import { SceneBoundary, supportsWebGL, textureUrl, toSceneSticker, whenIdle, type GlState } from "@/components/hero/webgl";
import type { SceneSticker } from "@/components/hero/sticker-body";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { PackKind, Sticker } from "@/lib/types";
import { cn } from "@/lib/cn";
import { stickerBounds, stickerCorners } from "@/lib/sticker-layout";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import type { InspectorInput } from "./inspector-scene";

const InspectorScene = dynamic(() => import("./inspector-scene"), { ssr: false });

const iconButton =
  "grid size-11 place-items-center border border-line-strong bg-paper text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-paper";

const pad = (value: number) => String(value).padStart(2, "0");

const POSTER_REST = { yaw: 0.32, pitch: -0.06 };

export interface StickerViewerProps {
  stickers: Sticker[];
  index: number;
  onIndexChange: (index: number) => void;
  kind: PackKind;
  material: string | null;
  /** Full-screen variant shown inside the dialog. */
  expanded?: boolean;
  /** When false the WebGL scene is not mounted (e.g. while the full-screen viewer owns the GPU). */
  live?: boolean;
  onExpand?: () => void;
  onClose?: () => void;
  className?: string;
}

/** Drag-to-inspect 3D view of one sticker, with a 2D poster that doubles as the no-WebGL fallback. */
export function StickerViewer({
  stickers,
  index,
  onIndexChange,
  kind,
  material,
  expanded = false,
  live = true,
  onExpand,
  onClose,
  className,
}: StickerViewerProps) {
  const { t } = useI18n();
  const words = t.kinds[kind];
  const count = stickers.length;
  const current = stickers[index];
  const [gl, setGl] = useState<GlState>("idle");
  const [dragging, setDragging] = useState(false);
  const [inView, setInView] = useState(true);
  const reducedMotion = usePrefersReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const input = useRef<InspectorInput>({ dragging: false, pendingX: 0, pendingY: 0, flips: 0, resets: 0 });

  const go = useCallback((step: number) => onIndexChange((index + step + count) % count), [count, index, onIndexChange]);
  const flip = () => {
    input.current.flips += 1;
  };
  const reset = () => {
    input.current.resets += 1;
  };

  useEffect(() => whenIdle(() => setGl(supportsWebGL() ? "loading" : "unsupported")), []);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const poster = kind === "posters";
  // 3D needs margin for tilt/shadow. Poster 2D fallback uses fill + inset instead of this.
  const coverage = poster ? { width: 0.74, height: 0.88 } : { width: 0.72, height: 0.8 };
  const sceneSticker = useMemo<SceneSticker>(() => toSceneSticker(current, kind), [current, kind]);
  const bounds = useMemo(() => stickerBounds(stickers), [stickers]);
  const preload = useMemo(() => {
    const neighbors = [stickers[(index + 1) % count], stickers[(index - 1 + count) % count]];
    const urls = neighbors.map(textureUrl);
    if (current.back) urls.push(textureUrl(current.back));
    return urls;
  }, [stickers, index, count, current.back]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "f" || event.key === "F") flip();
    else if (event.key === "r" || event.key === "R") reset();
    else return;
    event.preventDefault();
  };

  const endDrag = (event: React.PointerEvent) => {
    if (dragRef.current?.id !== event.pointerId) return;
    dragRef.current = null;
    input.current.dragging = false;
    setDragging(false);
  };

  const onGlReady = useCallback(() => setGl("ready"), []);
  const onGlError = useCallback(() => setGl("unsupported"), []);
  const showScene = live && (gl === "loading" || gl === "ready");
  const sceneVisible = showScene && gl === "ready";

  return (
    <div className={cn("flex flex-col", className)} onKeyDown={onKeyDown}>
      <div
        ref={stageRef}
        role="group"
        aria-roledescription={words.label}
        aria-label={format(words.stage, { name: current.name })}
        tabIndex={0}
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (event.button !== 0 || !sceneVisible) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          input.current.dragging = true;
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          if (!drag || drag.id !== event.pointerId) return;
          input.current.pendingX += event.clientX - drag.x;
          input.current.pendingY += event.clientY - drag.y;
          drag.x = event.clientX;
          drag.y = event.clientY;
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={reset}
        className={cn(
          "relative flex-1 select-none overflow-hidden outline-offset-[-2px]",
          expanded ? "touch-none" : "touch-pan-y",
          sceneVisible && (dragging ? "cursor-grabbing" : "cursor-grab"),
          expanded
            ? "min-h-0 bg-card"
            : poster
              ? // A4 stage that fills the column — paper bg matches the page so no ghost rectangle.
                "mx-auto aspect-[3/4] w-full max-h-[min(90svh,960px)] max-w-[min(100%,calc(min(90svh,960px)*3/4))] bg-transparent"
              : cn(
                  "bg-card",
                  bounds.height / bounds.width > 1.25
                    ? "aspect-[5/7] max-h-[78svh] w-full"
                    : cn("max-h-[72svh] w-full sm:aspect-[5/4]", bounds.height > bounds.width ? "aspect-[4/5]" : "aspect-square"),
                ),
        )}
      >
        {!poster && <CropMarks className="inset-3 z-10" />}

        {/* Unmount the flat preview once WebGL is up so it cannot ghost behind the tilted sheet. */}
        {!sceneVisible &&
          (poster ? (
            <div className="absolute inset-[2%] sm:inset-[2.5%]">
              <ProtectedImage
                key={current.id}
                src={current.src}
                alt={current.alt}
                fill
                sizes={expanded ? "92vw" : "(min-width: 1024px) 55vw, 94vw"}
                loading="eager"
                frameClassName="absolute inset-0"
                className="object-contain shadow-[0_20px_48px_-30px_rgba(17,17,17,0.4)]"
              />
            </div>
          ) : (
            <div className="absolute inset-0 grid place-items-center [container-type:size]">
              <ProtectedImage
                key={current.id}
                src={current.src}
                alt={current.alt}
                width={current.width}
                height={current.height}
                sizes={expanded ? "92vw" : "(min-width: 1024px) 30vw, 70vw"}
                loading="eager"
                frameClassName="max-w-none"
                className="h-auto max-w-none shadow-[0_2px_2px_rgba(17,17,17,0.08),0_30px_40px_-24px_rgba(17,17,17,0.45)]"
                style={{
                  width: `calc(${current.scale} * min(${(coverage.height * 100) / bounds.height}cqh, ${(coverage.width * 100) / bounds.width}cqw))`,
                  ...stickerCorners(current),
                }}
              />
            </div>
          ))}

        {showScene && (
          <SceneBoundary onError={onGlError}>
            <div className={cn("absolute inset-0 transition-opacity duration-500", sceneVisible ? "opacity-100" : "opacity-0")}>
              <InspectorScene
                sticker={sceneSticker}
                bounds={bounds}
                coverage={coverage}
                restPose={poster ? POSTER_REST : undefined}
                softShadow={poster}
                preload={preload}
                inputRef={input}
                reducedMotion={reducedMotion}
                paused={!inView}
                onReady={onGlReady}
                onError={onGlError}
              />
            </div>
          </SceneBoundary>
        )}

        <p
          className={cn(
            "label pointer-events-none absolute left-5 top-5 z-10 flex items-center gap-2 max-sm:left-4 max-sm:top-4 max-sm:text-[0.5625rem]",
            poster ? "bg-paper/85 px-1.5 py-0.5 text-ink backdrop-blur-sm" : "text-ink",
          )}
        >
          <span aria-hidden className="size-1.5 bg-accent" />
          {pad(index + 1)} / {pad(count)}
        </p>
        <p
          className={cn(
            "label pointer-events-none absolute right-5 top-5 z-10 max-w-[50%] truncate text-right max-sm:right-4 max-sm:top-4 max-sm:text-[0.5625rem]",
            poster ? "bg-paper/85 px-1.5 py-0.5 text-ink backdrop-blur-sm" : "text-ink",
          )}
          aria-live="polite"
        >
          {current.name}
        </p>
        <p
          className={cn(
            "label pointer-events-none absolute bottom-5 left-5 z-10 max-sm:bottom-4 max-sm:left-4 max-sm:text-[0.5625rem]",
            poster ? "bg-paper/85 px-1.5 py-0.5 text-muted backdrop-blur-sm" : "text-muted",
          )}
          aria-hidden
        >
          {gl === "unsupported" ? (
            t.viewer.unavailable
          ) : (
            <>
              {t.viewer.dragToInspect}
              <span className="hidden sm:inline">{t.viewer.doubleClick}</span>
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-4">
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className={iconButton} aria-label={words.previous}>
              <ChevronLeft aria-hidden strokeWidth={1.5} className="size-5" />
            </button>
            <button type="button" onClick={() => go(1)} className={iconButton} aria-label={words.next}>
              <ChevronRight aria-hidden strokeWidth={1.5} className="size-5" />
            </button>
          </>
        )}
        {gl !== "unsupported" && (
          <>
            {count > 1 && <span aria-hidden className="mx-1.5 h-6 w-px bg-line" />}
            <button type="button" onClick={flip} className={iconButton} aria-label={t.viewer.flip}>
              <FlipHorizontal2 aria-hidden strokeWidth={1.5} className="size-[1.1rem]" />
            </button>
            <button type="button" onClick={reset} className={iconButton} aria-label={t.viewer.reset}>
              <RotateCcw aria-hidden strokeWidth={1.5} className="size-[1.1rem]" />
            </button>
          </>
        )}
        <div className="ml-auto">
          {expanded ? (
            <button type="button" onClick={onClose} className={iconButton} aria-label={t.viewer.close} autoFocus>
              <X aria-hidden strokeWidth={1.5} className="size-5" />
            </button>
          ) : (
            onExpand && (
              <button type="button" onClick={onExpand} className={iconButton} aria-label={t.viewer.open} aria-haspopup="dialog">
                <Maximize2 aria-hidden strokeWidth={1.5} className="size-[1.1rem]" />
              </button>
            )
          )}
        </div>
      </div>
      {material && <PrintNote material={material} kind={kind} t={t} className="mt-3 text-xs" />}
    </div>
  );
}
