/* Points table and net run rate, worked out the way the IPL does it.

   Points: win 2, tie (no Super Over) or no result 1 each, loss 0.
   NRR   : (runs scored / overs faced) - (runs conceded / overs bowled), over all matches together.
           A side that is all out counts as having faced its full quota of overs.
           No-result matches and Super Over runs are left out.
   Order : points, then wins, then NRR. */

export interface PtTeam { id: string; name: string; }
export interface Innings { runs: number; balls: number; allOut: boolean; }
export interface PtMatch {
  id: string;
  a: string; b: string;      // team ids
  overs: number;             // overs per side in this match
  noResult: boolean;
  inA: Innings; inB: Innings;
  superOver?: string;        // id of the Super Over winner when scores are level
}
export interface PtData { overs: number; teams: PtTeam[]; matches: PtMatch[]; }
export interface PtRow { team: PtTeam; p: number; w: number; l: number; t: number; nr: number; pts: number; nrr: number; rf: number; bf: number; ra: number; bb: number; }

/** Cricket overs to balls: "19.3" is 19 overs 3 balls = 117. Null when not valid. */
export function parseOvers(s: string): number | null {
  const m = /^(\d{1,3})(?:\.([0-5]))?$/.exec(s.trim().replace(",", "."));
  return m ? Number(m[1]) * 6 + Number(m[2] ?? 0) : null;
}
export const fmtOvers = (balls: number) => balls % 6 ? `${Math.floor(balls / 6)}.${balls % 6}` : `${balls / 6}`;
export const fmtNrr = (n: number) => { const s = n.toFixed(3); return Number(s) === 0 ? "0.000" : n > 0 ? `+${s}` : s; };

/** Winning team id, "tie" or "nr". */
export function matchResult(m: PtMatch): string {
  if (m.noResult) return "nr";
  if (m.inA.runs !== m.inB.runs) return m.inA.runs > m.inB.runs ? m.a : m.b;
  return m.superOver || "tie";
}

export function pointsTable(d: PtData): PtRow[] {
  const rows = new Map<string, PtRow>(d.teams.map(team => [team.id, { team, p:0, w:0, l:0, t:0, nr:0, pts:0, nrr:0, rf:0, bf:0, ra:0, bb:0 }]));
  for (const m of d.matches) {
    const res = matchResult(m);
    const faced = (i: Innings) => i.allOut ? m.overs * 6 : i.balls;
    for (const [id, own, opp] of [[m.a, m.inA, m.inB], [m.b, m.inB, m.inA]] as const) {
      const r = rows.get(id);
      if (!r) continue;
      r.p++;
      if (res === "nr") { r.nr++; r.pts += 1; continue; }
      if (res === "tie") { r.t++; r.pts += 1; }
      else if (res === id) { r.w++; r.pts += 2; }
      else r.l++;
      r.rf += own.runs; r.bf += faced(own);
      r.ra += opp.runs; r.bb += faced(opp);
    }
  }
  for (const r of rows.values()) r.nrr = (r.bf ? r.rf * 6 / r.bf : 0) - (r.bb ? r.ra * 6 / r.bb : 0);
  return [...rows.values()].sort((x, y) => y.pts - x.pts || y.w - x.w || y.nrr - x.nrr || x.team.name.localeCompare(y.team.name));
}
