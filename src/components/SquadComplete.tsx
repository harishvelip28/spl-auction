import type { Team } from "../types";
import { TeamAvatar } from "./TeamAvatar";

/* "Squad complete" celebration: shown on the console and the projector when a team reaches the
   minimum squad size (icon player included). Stays up until closed with ✕ (or Esc / Enter on the console). */

const CONFETTI = Array.from({ length: 48 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 53) % 100) / 60,
  dur: 2.2 + ((i * 29) % 100) / 70,
  size: 8 + ((i * 17) % 8),
  hue: ["#f0c040", "#30d158", "#ff5f57", "#5ac8fa", "#ffffff", "#bf5af2"][i % 6],
}));

export function SquadComplete({ team, count, big = false, onClose, hideClose = false }: {
  team: Pick<Team, "name" | "color" | "logo">;
  count: number;
  /** Projector sizing. */
  big?: boolean;
  onClose?: () => void;
  /** Projector: hide the ✕ with the cursor when the mouse is idle. */
  hideClose?: boolean;
}) {
  const k = big ? 1.6 : 1;
  return (
    <div style={{ position:"fixed", inset:0, zIndex:50, display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden",
      background:`radial-gradient(circle at center, ${team.color}55 0%, rgba(3,7,16,.92) 65%)`, backdropFilter:"blur(6px)" }}>
      <style>{`
        @keyframes scFall { 0%{transform:translateY(-10vh) rotate(0deg);opacity:1} 100%{transform:translateY(110vh) rotate(720deg);opacity:.6} }
        @keyframes scPop  { 0%{transform:scale(.3);opacity:0} 60%{transform:scale(1.08)} 100%{transform:scale(1);opacity:1} }
        @keyframes scGlow { 0%,100%{box-shadow:0 0 30px ${team.color}88} 50%{box-shadow:0 0 80px ${team.color}} }
      `}</style>
      {CONFETTI.map((c, i) => (
        <span key={i} style={{ position:"absolute", top:0, left:`${c.left}%`, width:c.size * k, height:c.size * k * 0.5, background:c.hue, borderRadius:2,
          animation:`scFall ${c.dur}s linear ${c.delay}s infinite`, opacity:0 }} />
      ))}
      <div style={{ position:"relative", display:"flex", flexDirection:"column", alignItems:"center", gap:14 * k, padding:`${28 * k}px ${44 * k}px`, borderRadius:24,
        background:"rgba(7,16,30,.92)", border:`3px solid ${team.color}`, animation:"scPop .5s cubic-bezier(.34,1.56,.64,1), scGlow 1.6s ease-in-out infinite", textAlign:"center", maxWidth:"90vw" }}>
        {onClose && !hideClose && (
          <button onClick={onClose} onDoubleClick={e => e.stopPropagation()} title="Close" aria-label="Close"
            style={{ position:"absolute", top:10, right:10, width:36 * k, height:36 * k, borderRadius:"50%", border:"1px solid #2a3d6a",
              background:"#111f3a", color:"#c0d4f0", fontSize:18 * k, fontWeight:900, cursor:"pointer", lineHeight:1 }}>✕</button>
        )}
        <div style={{ fontSize:56 * k, lineHeight:1 }}>🏆</div>
        <div style={{ fontSize:40 * k, fontWeight:900, letterSpacing:3 * k, color:"#30d158", textShadow:"0 0 30px rgba(48,209,88,.6)" }}>SQUAD COMPLETE!</div>
        {team.logo && <TeamAvatar team={team} size={90 * k} border={4} />}
        <div style={{ fontSize:34 * k, fontWeight:900, color:team.color, textShadow:`0 0 30px ${team.color}88` }}>{team.name}</div>
        <div style={{ fontSize:20 * k, fontWeight:700, color:"#c0d4f0" }}>{count} players in the squad 🎉</div>
        {onClose && !big && <div style={{ fontSize:13, color:"#4a6080", marginTop:4 }}>Press ✕, Esc or Enter to close</div>}
      </div>
    </div>
  );
}
