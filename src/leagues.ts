/* ═══════════════════════════════════════════════════════════════════
   LEAGUES — each league keeps its own setup, auction, players and
   live-share link in this browser. After login the operator picks one;
   the choice is remembered until they press "Switch league".

   To add a league, add an entry below with a new short id.
   csv = the published CSV link of its registration responses sheet
   (used as the starting sheet in Setup step 4).
   SPL keeps the original storage keys, so data saved before leagues
   existed stays with SPL.
═══════════════════════════════════════════════════════════════════ */

export interface League { id: string; name: string; csv: string; }

export const LEAGUES: League[] = [
  { id: "spl", name: "Shigao Premier League",
    csv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQV-iC-2D3yqAu0so57LRjd6UWDyiBu0IfWTCE-azhjIVh-rvY25Z3FHVetylBdkUTAr5uT8KFgJi7i/pub?gid=1681080696&single=true&output=csv" },
  { id: "dcl", name: "Dharbandora Cricket League",
    csv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRmCVOnX6O6hRMYgkvYVR9a6fsdlb-FU5Dsb90T86VKOSKZiZZAdmiR_BLSN-_sXm1d0CfQkxny8j-n/pub?gid=334787007&single=true&output=csv" },
];

/** Shared by every window in this browser, so the projector follows the console's league. */
export const ACTIVE_LEAGUE_KEY = "auction-active-league-v1";

export function activeLeague(): League | null {
  try { const id = localStorage.getItem(ACTIVE_LEAGUE_KEY); return LEAGUES.find(l => l.id === id) ?? null; } catch { return null; }
}
export function setActiveLeague(id: string | null) {
  try { if (id) localStorage.setItem(ACTIVE_LEAGUE_KEY, id); else localStorage.removeItem(ACTIVE_LEAGUE_KEY); } catch { /* choice lasts this page only */ }
}

/** Storage key for the active league: SPL uses the plain key, other leagues add "@<id>". */
export function leagueKey(base: string): string {
  const id = activeLeague()?.id ?? "spl";
  return id === "spl" ? base : `${base}@${id}`;
}
