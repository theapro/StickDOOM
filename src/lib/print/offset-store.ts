import { useSyncExternalStore } from "react";
import { sheetDefaults } from "@/config/print";
import type { Point } from "./sheet";

/**
 * Printer back-side corrections, kept in localStorage. Values stay strings so half-typed input
 * ("-", "1.") is never rewritten under the user's cursor; `toCorrection` turns them into numbers.
 */
const KEY = "stickdoom.print.backOffset.v1";

export interface OffsetValue {
  x: string;
  y: string;
}

export interface OffsetState {
  x: string;
  y: string;
  /** Keyed by card number (1-based). */
  cards: Record<string, OffsetValue>;
}

const EMPTY: OffsetState = { x: "", y: "", cards: {} };

let cache: { raw: string | null; state: OffsetState } = { raw: null, state: EMPTY };
const listeners = new Set<() => void>();

function parse(raw: string | null): OffsetState {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<OffsetState>;
    const cards: Record<string, OffsetValue> = {};
    for (const [key, value] of Object.entries(data.cards ?? {})) {
      cards[key] = { x: String(value?.x ?? ""), y: String(value?.y ?? "") };
    }
    return { x: String(data.x ?? ""), y: String(data.y ?? ""), cards };
  } catch {
    return EMPTY;
  }
}

export function getOffsetSnapshot(): OffsetState {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cache.state;
  }
  if (raw === cache.raw) return cache.state;
  cache = { raw, state: parse(raw) };
  return cache.state;
}

export const getOffsetServerSnapshot = () => EMPTY;

export function subscribeOffsets(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function useBackOffsets(): OffsetState {
  return useSyncExternalStore(subscribeOffsets, getOffsetSnapshot, getOffsetServerSnapshot);
}

export function writeOffsets(next: OffsetState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage may be blocked; fall back to in-memory state for this session.
    cache = { raw: JSON.stringify(next), state: next };
  }
  listeners.forEach((listener) => listener());
}

export function parseMm(value: string) {
  const number = Number.parseFloat(value.replace(/\u2212/g, "-").replace(",", "."));
  return Number.isFinite(number) ? number : 0;
}

export function clampOffset(value: number, limit: number = sheetDefaults.maxOffsetMm) {
  return Math.min(limit, Math.max(-limit, value));
}

export const roundMm = (value: number) => Math.round(value * 100) / 100;

/** Numbers for the layout: one whole-sheet shift and a per-card map keyed by 0-based card index. */
export function toCorrection(state: OffsetState): { global: Point; perCard: Map<number, Point> } {
  const perCard = new Map<number, Point>();
  for (const [key, value] of Object.entries(state.cards)) {
    const index = Number.parseInt(key, 10) - 1;
    if (index < 0 || Number.isNaN(index)) continue;
    const point = { x: clampOffset(parseMm(value.x)), y: clampOffset(parseMm(value.y)) };
    if (point.x !== 0 || point.y !== 0) perCard.set(index, point);
  }
  return { global: { x: clampOffset(parseMm(state.x)), y: clampOffset(parseMm(state.y)) }, perCard };
}

const NUMBER = "([-+\\u2212]?\\d+(?:[.,]\\d+)?)";
const LABELLED = new RegExp(
  `(?:card|karta|kartochka|\\u043a\\u0430\\u0440\\u0442\\u043e\\u0447\\u043a\\u0430|#)?\\s*(\\d+)\\s*[:=]\\s*x\\s*${NUMBER}\\s*[,;\\s]\\s*y\\s*${NUMBER}`,
  "gi",
);
const TABLE_ROW = new RegExp(`^\\s*(\\d+)[\\s,;\\t]+${NUMBER}[\\s,;\\t]+${NUMBER}\\s*$`);

/** "card 1: x0.1, y-0.2" lines or "1  0.1  -0.2" table rows → card number (1-based) → shift. */
export function parseReadings(text: string): Map<number, Point> {
  const readings = new Map<number, Point>();
  for (const match of text.matchAll(LABELLED)) {
    readings.set(Number(match[1]), { x: parseMm(match[2]), y: parseMm(match[3]) });
  }
  for (const line of text.split(/\r?\n/)) {
    const match = TABLE_ROW.exec(line);
    if (match) readings.set(Number(match[1]), { x: parseMm(match[2]), y: parseMm(match[3]) });
  }
  return readings;
}

/** "Add results": readings add to what is already stored, so re-testing a corrected sheet still converges. */
export function addReadings(state: OffsetState, readings: ReadonlyMap<number, Point>): OffsetState {
  const cards = { ...state.cards };
  for (const [number, point] of readings) {
    const key = String(number);
    const current = cards[key] ?? { x: "", y: "" };
    cards[key] = {
      x: String(roundMm(clampOffset(parseMm(current.x) + point.x))),
      y: String(roundMm(clampOffset(parseMm(current.y) + point.y))),
    };
  }
  return { ...state, cards };
}
