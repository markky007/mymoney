"use client";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { coarsePointer, haptic, SLOP, swallowNextClick } from "./gesture";

const WIDTH = 88; // width of one revealed action
let closeOpen: (() => void) | null = null; // only one row stays open

/**
 * Swipe a list row sideways to reveal actions: right shows the left action, left the right one.
 * The row's position lives in the `--swipe-x` CSS variable and `data-side`, so a drag never re-renders React.
 */
export function useSwipeRow(ref: RefObject<HTMLDivElement | null>) {
  const drag = useRef<{ id: number; x: number; y: number; base: number; lock: "x" | "y" | null } | null>(null);
  // One stable controller per row: the document listener must be removable by identity.
  const [row] = useState(() => {
    let offset = 0, hide: ReturnType<typeof setTimeout> | null = null;
    const self = {
      get offset() {
        return offset;
      },
      move(x: number, dragging: boolean) {
        const el = ref.current;
        if (!el) return;
        if (hide) clearTimeout(hide);
        offset = x;
        el.style.setProperty("--swipe-x", `${x}px`);
        el.toggleAttribute("data-dragging", dragging);
        if (x !== 0) el.dataset.side = x < 0 ? "left" : "right";
        // Keep the actions mounted until the row has slid back over them.
        else if (!dragging) hide = setTimeout(() => delete el.dataset.side, 260);
      },
      close() {
        self.move(0, false);
        if (closeOpen === self.close) closeOpen = null;
        document.removeEventListener("pointerdown", self.outside, true);
      },
      outside(event: Event) {
        if (!ref.current?.contains(event.target as Node)) self.close();
      },
      dispose() {
        if (hide) clearTimeout(hide);
        document.removeEventListener("pointerdown", self.outside, true);
        if (closeOpen === self.close) closeOpen = null;
      },
    };
    return self;
  });
  useEffect(() => row.dispose, [row]);

  return {
    close: row.close,
    handlers: {
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (!event.isPrimary || !coarsePointer()) return;
        if ((event.target as HTMLElement).closest(".swipe-actions")) return;
        if (closeOpen && closeOpen !== row.close) closeOpen();
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, base: row.offset, lock: null };
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement>) {
        const d = drag.current;
        if (!d || d.id !== event.pointerId) return;
        const dx = event.clientX - d.x, dy = event.clientY - d.y;
        if (!d.lock && Math.max(Math.abs(dx), Math.abs(dy)) > SLOP) d.lock = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (d.lock !== "x") return;
        // Past the action width the row resists instead of following the finger.
        const raw = d.base + dx, over = Math.abs(raw) - WIDTH;
        row.move(over > 0 ? Math.sign(raw) * (WIDTH + over / 4) : raw, true);
      },
      onPointerUp(event: ReactPointerEvent<HTMLElement>) {
        const d = drag.current;
        if (!d || d.id !== event.pointerId) return;
        drag.current = null;
        if (d.lock !== "x") return;
        swallowNextClick();
        const target = Math.abs(row.offset) > WIDTH / 2 ? Math.sign(row.offset) * WIDTH : 0;
        row.move(target, false);
        if (target) {
          haptic();
          closeOpen = row.close;
          document.addEventListener("pointerdown", row.outside, true);
        } else row.close();
      },
      onPointerCancel() {
        drag.current = null;
        row.move(row.offset ? Math.sign(row.offset) * WIDTH : 0, false);
      },
      // An open row closes on tap instead of opening the editor.
      onClickCapture(event: React.MouseEvent<HTMLElement>) {
        if (!row.offset || (event.target as HTMLElement).closest(".swipe-actions")) return;
        event.stopPropagation();
        event.preventDefault();
        row.close();
      },
    },
  };
}
