"use client";
import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { coarsePointer, haptic, SLOP, swallowNextClick } from "./gesture";

const DISTANCE = 64;
const EDGE = 24; // iOS owns the left edge for back-swipe
// Rows own their own swipe, and charts/inputs scroll or select horizontally.
const IGNORE = "input, select, textarea, dialog, .transaction-row, .swipe-row, .month-bars, .chart-scroll, .table-scroll, [data-no-swipe]";

/** Horizontal swipe on page content: left = next month, right = previous. Spread the result on the content wrapper. */
export function useSwipeMonth(onSwipe: (direction: 1 | -1) => void) {
  const start = useRef<{ id: number; x: number; y: number; lock: "x" | "y" | null; dx: number } | null>(null);
  return {
    onPointerDown(event: ReactPointerEvent<HTMLElement>) {
      if (!event.isPrimary || !coarsePointer() || event.clientX < EDGE) return;
      if ((event.target as HTMLElement).closest(IGNORE)) return;
      start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, lock: null, dx: 0 };
    },
    onPointerMove(event: ReactPointerEvent<HTMLElement>) {
      const s = start.current;
      if (!s || s.id !== event.pointerId) return;
      const dx = event.clientX - s.x, dy = event.clientY - s.y;
      s.dx = dx;
      if (!s.lock && Math.max(Math.abs(dx), Math.abs(dy)) > SLOP) s.lock = Math.abs(dx) > Math.abs(dy) * 2 ? "x" : "y";
    },
    onPointerUp(event: ReactPointerEvent<HTMLElement>) {
      const s = start.current;
      if (!s || s.id !== event.pointerId) return;
      start.current = null;
      if (s.lock !== "x") return;
      swallowNextClick();
      if (Math.abs(s.dx) < DISTANCE) return;
      haptic();
      onSwipe(s.dx < 0 ? 1 : -1);
    },
    onPointerCancel() {
      start.current = null;
    },
  };
}
