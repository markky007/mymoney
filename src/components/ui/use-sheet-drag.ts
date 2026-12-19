"use client";
import { useRef, type PointerEvent as ReactPointerEvent } from "react";

const DISMISS_RATIO = 0.3;
const DISMISS_VELOCITY = 0.6; // px per ms
const SPRING_BACK = 260;

/**
 * Drag-to-dismiss for a bottom sheet. Attach the returned handlers to the grab area only
 * (header/handle) so scrolling the sheet's content never starts a drag.
 * `onDismiss` goes through the same path as the close button, so dirty guards still apply:
 * when the sheet does not start closing, it springs back.
 */
export function useSheetDrag(onDismiss: () => void, enabled: () => boolean) {
  const state = useRef<{ id: number; startY: number; lastY: number; lastT: number; velocity: number; dy: number } | null>(null);

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (!enabled() || !event.isPrimary || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, a, input, select, textarea")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    state.current = { id: event.pointerId, startY: event.clientY, lastY: event.clientY, lastT: event.timeStamp, velocity: 0, dy: 0 };
  }
  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    const drag = state.current, el = event.currentTarget.closest<HTMLElement>("dialog");
    if (!drag || drag.id !== event.pointerId || !el) return;
    const dt = event.timeStamp - drag.lastT;
    if (dt > 0) drag.velocity = (event.clientY - drag.lastY) / dt;
    drag.lastY = event.clientY;
    drag.lastT = event.timeStamp;
    const dy = event.clientY - drag.startY;
    // Pulling up resists instead of moving the sheet off its anchor.
    drag.dy = dy < 0 ? dy / 8 : dy;
    el.style.transition = "none";
    el.style.transform = `translateY(${drag.dy}px)`;
  }
  function finish(event: ReactPointerEvent<HTMLElement>, cancelled: boolean) {
    const drag = state.current, el = event.currentTarget.closest<HTMLElement>("dialog");
    if (!drag || drag.id !== event.pointerId) return;
    state.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!el) return;
    const dismiss = !cancelled && (drag.dy > el.offsetHeight * DISMISS_RATIO || (drag.dy > 24 && drag.velocity > DISMISS_VELOCITY));
    const from = drag.dy;
    if (dismiss) {
      // The exit animation continues from where the finger left the sheet.
      el.style.setProperty("--drag-y", `${from}px`);
      onDismiss();
    }
    requestAnimationFrame(() => {
      el.style.transition = "";
      el.style.transform = "";
      if (el.hasAttribute("data-closing") || from === 0) return;
      el.animate(
        [{ transform: `translateY(${from}px)` }, { transform: "translateY(0)" }],
        { duration: SPRING_BACK, easing: "cubic-bezier(.32,.72,0,1)" },
      );
    });
  }
  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => finish(event, false),
    onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => finish(event, true),
  };
}
