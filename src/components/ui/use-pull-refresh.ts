"use client";
import { useEffect, useRef } from "react";
import { coarsePointer, haptic } from "./gesture";

const TRIGGER = 64; // displayed pull distance (finger travel is halved)
const IGNORE = "input, textarea, select, dialog, .chart-scroll, .table-scroll, .swipe-row[data-side], [data-no-swipe]";

/**
 * Pull down at the top of the page to reload. Touch Events, not Pointer Events: on page content the browser
 * owns vertical panning, so it cancels pointer events the moment a pan starts.
 * Attach the returned ref to the indicator element; its position is driven through `--pull` and `data-state`.
 */
export function usePullRefresh(onRefresh: () => Promise<void>, enabled: boolean) {
  const indicator = useRef<HTMLDivElement>(null);
  const refresh = useRef(onRefresh);
  useEffect(() => {
    refresh.current = onRefresh;
  });
  useEffect(() => {
    const el = indicator.current;
    if (!enabled || !el || !coarsePointer()) return;
    let startY = 0, pull = 0, tracking = false, busy = false;
    const show = (state: string, px: number) => {
      el.dataset.state = state;
      el.style.setProperty("--pull", `${px}px`);
    };
    const onStart = (event: TouchEvent) => {
      tracking = false;
      if (busy || event.touches.length !== 1 || window.scrollY > 0) return;
      if ((event.target as HTMLElement).closest(IGNORE) || document.querySelector("dialog[open]")) return;
      startY = event.touches[0].clientY;
      pull = 0;
      tracking = true;
    };
    const onMove = (event: TouchEvent) => {
      if (!tracking) return;
      const dy = event.touches[0].clientY - startY;
      if (dy <= 0 || window.scrollY > 0) {
        if (pull) show("", 0);
        pull = 0;
        return;
      }
      event.preventDefault();
      pull = Math.min(dy / 2, TRIGGER * 1.5);
      show(pull >= TRIGGER ? "ready" : "pulling", pull);
    };
    const onEnd = async () => {
      if (!tracking) return;
      tracking = false;
      if (pull < TRIGGER) return show("", 0);
      busy = true;
      haptic();
      show("loading", TRIGGER);
      try {
        await refresh.current();
      } finally {
        busy = false;
        show("", 0);
      }
    };
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, [enabled]);
  return indicator;
}
