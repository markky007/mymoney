"use client";
import { useSyncExternalStore } from "react";

const query = "(min-width: 1024px)";
function subscribe(change: () => void) {
  const list = window.matchMedia(query);
  list.addEventListener("change", change);
  return () => list.removeEventListener("change", change);
}
/** Desktop keeps forms inline; phones and tablets open them as sheets. Matches the CSS breakpoint. */
export function useDesktop() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
