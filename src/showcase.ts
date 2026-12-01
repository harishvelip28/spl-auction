/* Team-view slideshow state for the projector. Lives outside the component so the position and pause
   survive the view stepping aside while bids are open, and console commands land even when it's off screen. */

export type ShowcaseAction = "prev" | "next" | "pause" | "play" | "toggle";

export const showcase = { at: 0, paused: false, listeners: new Set<() => void>() };

/** A number jumps that many teams forward (negative = back). */
export function showcaseCommand(a: ShowcaseAction | number) {
  if (typeof a === "number") showcase.at += a;
  else if (a === "prev") showcase.at -= 1;
  else if (a === "next") showcase.at += 1;
  else showcase.paused = a === "toggle" ? !showcase.paused : a === "pause";
  showcase.listeners.forEach(f => f());
}
