import React, { useState } from "react";
import { LEAGUES } from "./leagues";
import { LEAGUE_LOGOS } from "./downloads";
import { fmtNrr, fmtOvers, matchResult, parseOvers, pointsTable } from "./points";
import { pointsTableImage } from "./pointsImage";
import type { Innings, PtData, PtMatch } from "./points";

const GOLD = "#f0c040";
const card: React.CSSProperties = { background:"#07101e", border:"1px solid #1a2d50", borderRadius:14, padding:18, marginBottom:18 };
const h2: React.CSSProperties = { fontSize:16, fontWeight:800, color:GOLD, margin:"0 0 12px" };
const inp: React.CSSProperties = { width:"100%", minWidth:0, padding:"10px 12px", fontSize:16, color:"#fff", background:"#0a1528", border:"1px solid #1a2d50", borderRadius:8 };
const lbl: React.CSSProperties = { display:"block", fontSize:12, fontWeight:700, color:"#8aa0c8", marginBottom:4 };
const btn: React.CSSProperties = { padding:"10px 16px", fontSize:14, fontWeight:800, cursor:"pointer", background:GOLD, color:"#050a14", border:"none", borderRadius:8 };
const ghost: React.CSSProperties = { ...btn, padding:"7px 12px", fontSize:13, background:"#111f3a", color:"#90a4d4" };
const check: React.CSSProperties = { display:"flex", alignItems:"center", gap:8, fontSize:14, color:"#c0cce4", cursor:"pointer" };

/** Phones can hand an image straight to WhatsApp; most desktop browsers can only download it. */
const canShareImage = (() => {
  try { return !!navigator.canShare?.({ files: [new File([""], "table.png", { type:"image/png" })] }); } catch { return false; }
})();

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const storeKey = (league: string) => `points-table-v1@${league}`;

function load(league: string): PtData {
  try {
    const d = JSON.parse(localStorage.getItem(storeKey(league)) ?? "null") as PtData | null;
    if (d && Array.isArray(d.teams) && Array.isArray(d.matches)) return d;
  } catch { /* unreadable: start fresh */ }
  // First logo in a pack is the league's own; the rest are its teams.
  const name = LEAGUES.find(l => l.id === league)?.name;
  const teams = LEAGUE_LOGOS.find(l => l.league === name)?.logos.slice(1) ?? [];
  return { overs: 20, teams: teams.map(t => ({ id: newId(), name: t.title })), matches: [] };
}

interface Side { team: string; runs: string; overs: string; allOut: boolean; }
interface Form { id: string | null; overs: string; noResult: boolean; superOver: string; a: Side; b: Side; }
const blankSide: Side = { team:"", runs:"", overs:"", allOut:false };
const blankForm = (overs: number): Form => ({ id:null, overs:String(overs), noResult:false, superOver:"", a:blankSide, b:blankSide });

export default function PointsTable({ onBack }: { onBack: () => void }) {
  const [league, setLeague] = useState(LEAGUES[0].id);
  const [data, setData] = useState<PtData>(() => load(LEAGUES[0].id));
  const [form, setForm] = useState<Form>(() => blankForm(data.overs));
  const [newTeam, setNewTeam] = useState("");
  const [error, setError] = useState("");
  const [teamsOpen, setTeamsOpen] = useState(data.teams.length < 2);
  const [saved, setSaved] = useState("");
  const [imageError, setImageError] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);

  const save = (d: PtData) => {
    setData(d);
    try { localStorage.setItem(storeKey(league), JSON.stringify(d)); setSaveFailed(false); } catch { setSaveFailed(true); }
  };
  const switchLeague = (id: string) => {
    const d = load(id);
    setLeague(id); setData(d); setForm(blankForm(d.overs)); setNewTeam(""); setError(""); setSaved(""); setTeamsOpen(d.teams.length < 2);
  };

  const nameOf = (id: string) => data.teams.find(t => t.id === id)?.name || "Unnamed team";
  const rows = pointsTable(data);

  const sendImage = async (share: boolean) => {
    setImageError("");
    try {
      const l = LEAGUES.find(x => x.id === league);
      const blob = await pointsTableImage(l?.name ?? "Points table", l?.year ?? "", rows);
      const name = `${league}-points-table-${new Date().toLocaleDateString("en-CA")}.png`;
      if (share) { await navigator.share({ files: [new File([blob], name, { type:"image/png" })] }); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // share sheet closed
      setImageError(share ? "Could not share the image. Use Download image instead." : "Could not create the image. Please try again.");
    }
  };

  const addTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newTeam.trim();
    if (!name || data.teams.some(t => t.name.toLowerCase() === name.toLowerCase())) return;
    save({ ...data, teams: [...data.teams, { id: newId(), name }] });
    setNewTeam("");
  };
  const removeTeam = (id: string) => {
    if (data.matches.some(m => m.a === id || m.b === id)) { alert(`${nameOf(id)} has matches entered. Delete those matches first.`); return; }
    if (!confirm(`Remove ${nameOf(id)}?`)) return;
    save({ ...data, teams: data.teams.filter(t => t.id !== id) });
    setForm(f => ({ ...f, a: f.a.team === id ? { ...f.a, team:"" } : f.a, b: f.b.team === id ? { ...f.b, team:"" } : f.b }));
  };
  const setLeagueOvers = (v: string) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 100) return;
    save({ ...data, overs: n });
    if (!form.id) setForm(f => ({ ...f, overs: String(n) }));
  };

  const level = !form.noResult && form.a.runs.trim() !== "" && form.b.runs.trim() !== "" && Number(form.a.runs) === Number(form.b.runs);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved("");
    const { a, b } = form;
    if (!a.team || !b.team) { setError("Choose both teams."); return; }
    if (a.team === b.team) { setError("Choose two different teams."); return; }
    const overs = Number(form.overs);
    if (!Number.isInteger(overs) || overs < 1 || overs > 100) { setError("Overs per side must be a whole number from 1 to 100."); return; }
    const innings = (s: Side): Innings | string => {
      const who = nameOf(s.team);
      if (!/^\d{1,4}$/.test(s.runs.trim())) return `Enter the runs for ${who}.`;
      // All out counts as the full quota, so the exact overs are optional.
      const balls = s.allOut && !s.overs.trim() ? overs * 6 : parseOvers(s.overs);
      if (!balls) return `Enter the overs ${who} batted, e.g. 19.3 for 19 overs 3 balls (the digit after the dot is 0 to 5).`;
      if (balls > overs * 6) return `${who} can't bat more than ${overs} overs.`;
      return { runs: Number(s.runs), balls, allOut: s.allOut };
    };
    let inA: Innings = { runs:0, balls:0, allOut:false }, inB = inA;
    if (!form.noResult) {
      const x = innings(a), y = innings(b);
      if (typeof x === "string") { setError(x); return; }
      if (typeof y === "string") { setError(y); return; }
      inA = x; inB = y;
    }
    const m: PtMatch = { id: form.id ?? newId(), a:a.team, b:b.team, overs, noResult:form.noResult, inA, inB };
    if (level && (form.superOver === a.team || form.superOver === b.team)) m.superOver = form.superOver;
    save({ ...data, matches: form.id ? data.matches.map(x => x.id === m.id ? m : x) : [...data.matches, m] });
    setForm(blankForm(data.overs)); setError(""); setSaved(`Saved. ${resultText(m)}.`);
  };
  const edit = (m: PtMatch) => {
    const side = (team: string, i: Innings): Side => m.noResult ? { ...blankSide, team } : { team, runs:String(i.runs), overs:fmtOvers(i.balls), allOut:i.allOut };
    setForm({ id:m.id, overs:String(m.overs), noResult:m.noResult, superOver:m.superOver ?? "", a:side(m.a, m.inA), b:side(m.b, m.inB) });
    setError(""); setSaved("");
    document.getElementById("match-form")?.scrollIntoView({ behavior:"smooth" });
  };
  const removeMatch = (m: PtMatch) => {
    if (!confirm(`Delete ${nameOf(m.a)} v ${nameOf(m.b)}?`)) return;
    save({ ...data, matches: data.matches.filter(x => x.id !== m.id) });
    if (form.id === m.id) { setForm(blankForm(data.overs)); setError(""); }
  };

  const resultText = (m: PtMatch) => {
    const r = matchResult(m);
    return r === "nr" ? "No result: 1 point each" : r === "tie" ? "Tied: 1 point each" : `${nameOf(r)} won${m.superOver && m.inA.runs === m.inB.runs ? " (Super Over)" : ""}`;
  };
  const score = (i: Innings) => `${i.runs}${i.allOut ? " all out" : ""} (${fmtOvers(i.balls)} ov)`;

  const sideFields = (k: "a" | "b", title: string) => {
    const s = form[k];
    const set = (p: Partial<Side>) => setForm(f => ({ ...f, [k]: { ...f[k], ...p } }));
    return (
      <fieldset style={{ flex:"1 1 260px", minWidth:0, margin:0, border:"1px solid #1a2d50", borderRadius:10, padding:14 }}>
        <legend style={{ fontSize:13, fontWeight:800, color:"#c0cce4", padding:"0 6px" }}>{title}</legend>
        <label htmlFor={`${k}-team`} style={lbl}>Team</label>
        <select id={`${k}-team`} style={{ ...inp, marginBottom:12 }} value={s.team} onChange={e => set({ team:e.target.value })}>
          <option value="">Choose team</option>
          {data.teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        {!form.noResult && <>
          <div className="pt-score" style={{ display:"flex", gap:10, marginBottom:12 }}>
            <div style={{ flex:1, minWidth:0 }}>
              <label htmlFor={`${k}-runs`} style={lbl}>Runs</label>
              <input id={`${k}-runs`} style={inp} inputMode="numeric" autoComplete="off" value={s.runs} onChange={e => set({ runs:e.target.value })} />
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <label htmlFor={`${k}-overs`} style={lbl}>Overs batted</label>
              <input id={`${k}-overs`} style={inp} inputMode="decimal" autoComplete="off" placeholder="19.3" value={s.overs} onChange={e => set({ overs:e.target.value })} />
            </div>
          </div>
          <label className="pt-check" style={check}><input type="checkbox" checked={s.allOut} onChange={e => set({ allOut:e.target.checked })} /> All out (counts as full overs)</label>
        </>}
      </fieldset>
    );
  };

  const th: React.CSSProperties = { padding:"9px 8px", fontSize:12, fontWeight:800, color:"#8aa0c8", textAlign:"right", whiteSpace:"nowrap", borderBottom:"1px solid #1a2d50" };
  const td: React.CSSProperties = { padding:"11px 8px", fontSize:15, textAlign:"right", whiteSpace:"nowrap", borderBottom:"1px solid #111f3a", fontVariantNumeric:"tabular-nums" };

  return (
    <div className="pt-page" style={{ minHeight:"100vh", padding:"32px 16px", background:"radial-gradient(ellipse at top, #0c1a33 0%, #030710 60%)", color:"#fff", textAlign:"left",
      fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", boxSizing:"border-box" }}>
      <style>{`*{ box-sizing:border-box; }
        .pt-page summary{ cursor:pointer; list-style-position:inside; }
        .pt-page details:not([open]) > summary{ margin-bottom:0!important; }
        @media (max-width:600px){
          .pt-page{ padding:14px 10px 28px!important; }
          .pt-card{ padding:14px 12px!important; margin-bottom:12px!important; }
          .pt-page button, .pt-page input:not([type=checkbox]), .pt-page select{ min-height:48px; }
          .pt-page input[type=checkbox]{ width:24px; height:24px; flex-shrink:0; }
          .pt-check{ min-height:44px; padding-bottom:0!important; font-size:15px!important; }
          .pt-page summary{ padding:8px 0; }
          .pt-score input{ font-size:20px!important; font-weight:700; }
          .pt-submit{ flex:1; font-size:16px!important; }
          .pt-actions{ width:100%; }
          .pt-actions button{ flex:1; }
          .pt-wide{ display:none; }
          .pt-table th, .pt-table td{ padding-left:3px!important; padding-right:3px!important; font-size:14px!important; }
          .pt-table th{ font-size:12px!important; }
          .pt-table .pt-team{ min-width:70px!important; line-height:1.25; overflow-wrap:anywhere; }
        }`}</style>
      <div style={{ maxWidth:820, margin:"0 auto" }}>
        <button onClick={onBack} style={{ ...ghost, marginBottom:18 }}>← Back to login</button>
        <h1 style={{ fontSize:24, fontWeight:800, color:GOLD, margin:"0 0 14px", letterSpacing:0 }}>Points table &amp; net run rate</h1>

        <div style={{ display:"flex", flexWrap:"wrap", gap:12, marginBottom:18 }}>
          <div style={{ flex:"1 1 180px", minWidth:0 }}>
            <label htmlFor="pt-league" style={lbl}>League</label>
            <select id="pt-league" style={inp} value={league} onChange={e => switchLeague(e.target.value)}>
              {LEAGUES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div style={{ flex:"0 1 120px" }}>
            <label htmlFor="pt-overs" style={lbl}>Overs per side</label>
            <input id="pt-overs" key={`${league}-${data.overs}`} style={inp} type="number" min={1} max={100} defaultValue={data.overs} onBlur={e => { setLeagueOvers(e.target.value); }} />
          </div>
        </div>

        {saveFailed && <div role="alert" style={{ ...card, borderColor:"#5a1010", color:"#ff8a80" }}>Could not save in this browser. Your entries will be lost when you close the page.</div>}

        <section id="pt-standings" className="pt-card" style={card}>
          <h2 style={h2}>Points table</h2>
          {rows.length === 0 ? <div style={{ color:"#8aa0c8", fontSize:14 }}>Add your teams below to start.</div> : (
            <>
            <div style={{ overflowX:"auto" }}>
              <table className="pt-table" style={{ width:"100%", borderCollapse:"collapse" }}>
                <thead><tr>
                  <th style={{ ...th, textAlign:"left" }}>#</th>
                  <th style={{ ...th, textAlign:"left" }}>Team</th>
                  <th style={th} title="Played">P</th><th style={th} title="Won">W</th><th style={th} title="Lost">L</th>
                  <th style={th} title="Tied">T</th><th style={th} title="No result">NR</th><th style={th} title="Points">Pts</th><th style={th} title="Net run rate">NRR</th>
                  <th className="pt-wide" style={th} title="Runs scored / overs faced">For</th><th className="pt-wide" style={th} title="Runs conceded / overs bowled">Against</th>
                </tr></thead>
                <tbody>{rows.map((r, i) => (
                  <tr key={r.team.id}>
                    <td style={{ ...td, textAlign:"left", color:"#8aa0c8" }}>{i + 1}</td>
                    <td className="pt-team" style={{ ...td, textAlign:"left", fontWeight:700, whiteSpace:"normal", minWidth:120 }}>{r.team.name || "Unnamed team"}</td>
                    <td style={td}>{r.p}</td><td style={td}>{r.w}</td><td style={td}>{r.l}</td><td style={td}>{r.t}</td><td style={td}>{r.nr}</td>
                    <td style={{ ...td, fontWeight:800, color:GOLD }}>{r.pts}</td>
                    <td style={{ ...td, fontWeight:700 }}>{fmtNrr(r.nrr)}</td>
                    <td className="pt-wide" style={{ ...td, fontSize:13, color:"#8aa0c8" }}>{r.rf}/{fmtOvers(r.bf)}</td>
                    <td className="pt-wide" style={{ ...td, fontSize:13, color:"#8aa0c8" }}>{r.ra}/{fmtOvers(r.bb)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div className="pt-actions" style={{ display:"flex", gap:10, marginTop:14 }}>
              {canShareImage && <button style={{ ...btn, background:"#25d366" }} onClick={() => sendImage(true)}>Share to WhatsApp</button>}
              <button style={canShareImage ? ghost : btn} onClick={() => sendImage(false)}>Download image</button>
            </div>
            {imageError && <div role="alert" style={{ marginTop:10, fontSize:14, color:"#ff8a80" }}>{imageError}</div>}
            </>
          )}
        </section>

        <form id="match-form" className="pt-card" onSubmit={submit} style={card}>
          <h2 style={h2}>{form.id ? "Edit match" : "Add match result"}</h2>
          <div style={{ display:"flex", flexWrap:"wrap", gap:14, marginBottom:14 }}>
            {sideFields("a", "Batted first")}
            {sideFields("b", "Batted second")}
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", alignItems:"end", gap:18, marginBottom:14 }}>
            <div style={{ width:150 }}>
              <label htmlFor="m-overs" style={lbl}>Overs in this match</label>
              <input id="m-overs" style={inp} inputMode="numeric" value={form.overs} onChange={e => { const overs = e.target.value; setForm(f => ({ ...f, overs })); }} />
            </div>
            <label className="pt-check" style={{ ...check, paddingBottom:12 }}>
              <input type="checkbox" checked={form.noResult} onChange={e => { const noResult = e.target.checked; setForm(f => ({ ...f, noResult })); }} /> No result / abandoned
            </label>
            {level && (
              <div style={{ flex:"1 1 220px" }}>
                <label htmlFor="m-super" style={lbl}>Scores level: Super Over winner</label>
                <select id="m-super" style={inp} value={form.superOver} onChange={e => { const superOver = e.target.value; setForm(f => ({ ...f, superOver })); }}>
                  <option value="">None, match tied (1 point each)</option>
                  {[form.a.team, form.b.team].filter(Boolean).map((id, i) => <option key={i} value={id}>{nameOf(id)}</option>)}
                </select>
              </div>
            )}
          </div>
          {error && <div role="alert" style={{ marginBottom:14, padding:"10px 12px", fontSize:14, borderRadius:8, background:"#1e0808", border:"1px solid #5a1010", color:"#ff8a80" }}>{error}</div>}
          {saved && <div role="status" style={{ marginBottom:14, padding:"10px 12px", fontSize:14, borderRadius:8, background:"#0a2415", border:"1px solid #1c6b3a", color:"#7ee2a0" }}>
            {saved} <a href="#pt-standings" onClick={e => { e.preventDefault(); document.getElementById("pt-standings")?.scrollIntoView({ behavior:"smooth" }); }} style={{ color:GOLD, fontWeight:700, display:"inline-block", padding:"6px 0" }}>See table ↑</a>
          </div>}
          <div style={{ display:"flex", gap:10 }}>
            <button type="submit" className="pt-submit" style={btn}>{form.id ? "Save changes" : "Add match"}</button>
            {form.id && <button type="button" style={ghost} onClick={() => { setForm(blankForm(data.overs)); setError(""); }}>Cancel</button>}
          </div>
        </form>

        {data.matches.length > 0 && (
          <section className="pt-card" style={card}>
            <h2 style={h2}>Matches ({data.matches.length})</h2>
            {data.matches.map((m, i) => (
              <div key={m.id} style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:10, padding:"10px 0", borderTop: i ? "1px solid #111f3a" : "none" }}>
                <div style={{ flex:"1 1 260px", fontSize:14, lineHeight:1.5 }}>
                  <div>{i + 1}. <b>{nameOf(m.a)}</b>{!m.noResult && ` ${score(m.inA)}`} v <b>{nameOf(m.b)}</b>{!m.noResult && ` ${score(m.inB)}`}</div>
                  <div style={{ color:"#8aa0c8" }}>{resultText(m)}{m.overs !== data.overs && ` · ${m.overs} overs a side`}</div>
                </div>
                <div className="pt-actions" style={{ display:"flex", gap:10 }}>
                  <button style={ghost} onClick={() => edit(m)}>Edit</button>
                  <button style={{ ...ghost, color:"#ff8a80" }} onClick={() => removeMatch(m)}>Delete</button>
                </div>
              </div>
            ))}
          </section>
        )}

        <details className="pt-card" style={card} open={teamsOpen} onToggle={e => setTeamsOpen(e.currentTarget.open)}>
          <summary style={h2}>Teams ({data.teams.length}): add, rename or remove</summary>
          {data.teams.map(t => (
            <div key={t.id} style={{ display:"flex", gap:10, marginBottom:8 }}>
              <input aria-label="Team name" style={inp} value={t.name} onChange={e => save({ ...data, teams: data.teams.map(x => x.id === t.id ? { ...x, name:e.target.value } : x) })} />
              <button style={{ ...ghost, color:"#ff8a80" }} onClick={() => removeTeam(t.id)}>Remove</button>
            </div>
          ))}
          <form onSubmit={addTeam} style={{ display:"flex", gap:10, marginTop:12 }}>
            <input aria-label="New team name" placeholder="New team name" style={inp} value={newTeam} onChange={e => setNewTeam(e.target.value)} />
            <button type="submit" style={{ ...btn, whiteSpace:"nowrap" }}>Add team</button>
          </form>
        </details>

        <details className="pt-card" style={{ ...card, fontSize:14, lineHeight:1.6, color:"#c0cce4" }}>
          <summary style={h2}>How it is calculated</summary>
          <ul style={{ margin:0, paddingLeft:20 }}>
            <li>Win 2 points, tie or no result 1 point each, loss 0. A Super Over winner gets 2.</li>
            <li>NRR = (runs scored ÷ overs faced) − (runs conceded ÷ overs bowled), using totals from all matches.</li>
            <li>A team that is all out is counted as batting its full overs.</li>
            <li>No-result matches and Super Over runs don't affect NRR.</li>
            <li>Teams are ranked by points, then wins, then NRR.</li>
            <li>Rain-reduced match: set that match's overs per side. If the target was revised, enter the first team's runs as target minus 1, with the reduced overs.</li>
            <li>Enter league matches only, not playoffs. Entries are saved in this browser only.</li>
          </ul>
        </details>
      </div>
    </div>
  );
}
