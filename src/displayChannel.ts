/* Live events from the operator console to the projector display window (same browser).
   Auction state itself syncs through localStorage; this only carries the one-off animations. */
export type DisplayEvent =
  | { type: "sold"; player: string; team: string; color: string; price: number }
  | { type: "unsold"; player: string }
  /** A team just reached the minimum squad size (icon player included). */
  | { type: "complete"; team: string; color: string; count: number }
  | { type: "complete-close" }
  | { type: "reauction" }
  | { type: "going"; stage: 0 | 1 | 2 }
  /** Team view slideshow controls from the console. */
  | { type: "teams"; action: "prev" | "next" | "pause" | "play" }
  /** Random draw: the projector rolls through `names`, then lands on `player`. A tie-break draw rolls
      team names (no serial) under its own `title`. */
  | { type: "draw"; names: string[]; player: string; serial?: number; title?: string; color?: string };

const NAME = "spl-auction-display";

export function sendDisplay(e: DisplayEvent) {
  try { const c = new BroadcastChannel(NAME); c.postMessage(e); c.close(); } catch { /* no display support */ }
}

export function onDisplay(fn: (e: DisplayEvent) => void): () => void {
  try {
    const c = new BroadcastChannel(NAME);
    c.onmessage = m => fn(m.data as DisplayEvent);
    return () => c.close();
  } catch { return () => {}; }
}
