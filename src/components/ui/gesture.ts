/** Shared bits of the touch gestures: only touch-first devices swipe, and a drag never doubles as a tap. */
export const coarsePointer = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
/** Android only: iOS Safari has no Vibration API, so this is a silent no-op on iPhone. */
export const haptic = (ms = 10) => {
  if (typeof navigator !== "undefined") navigator.vibrate?.(ms);
};
/** After a drag past the slop distance the browser may still fire a click on lift-off; swallow exactly that one. */
export function swallowNextClick() {
  const stop = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
    done();
  };
  const timer = setTimeout(() => done(), 400);
  function done() {
    clearTimeout(timer);
    window.removeEventListener("click", stop, true);
  }
  window.addEventListener("click", stop, true);
}
export const SLOP = 10;
