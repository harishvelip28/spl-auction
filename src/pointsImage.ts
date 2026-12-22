import { fmtNrr } from "./points";
import type { PtRow } from "./points";

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";

/** Draws the points table as a 1080px wide PNG, sized to read well in a phone chat. */
export function pointsTableImage(league: string, season: string, rows: PtRow[]): Promise<Blob> {
  const W = 1080, PAD = 40, TOP = 210, ROW = 92, H = TOP + 64 + rows.length * ROW + 80;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  if (!g) return Promise.reject(new Error("Canvas not available"));

  /** Shrinks the font, then cuts with "…", so long names stay in their space. */
  const text = (s: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left", max = Infinity) => {
    g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle";
    let px = size;
    const fit = () => { g.font = `${weight} ${px}px ${FONT}`; return g.measureText(s).width <= max; };
    while (!fit() && px > size * 0.65) px--;
    if (!fit()) { while (s.length > 1 && g.measureText(s + "…").width > max) s = s.slice(0, -1); s = s.trimEnd() + "…"; }
    g.fillText(s, x, y);
  };

  g.fillStyle = "#07101e"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#f0c040"; g.fillRect(0, 0, W, 12);
  text(league, W / 2, 78, 54, "#f0c040", 800, "center", W - PAD * 2);
  text(["Points table", season].filter(Boolean).join(" · "), W / 2, 146, 34, "#c0cce4", 600, "center", W - PAD * 2);

  const cols: [string, number, (r: PtRow) => string][] = [
    ["P", 560, r => String(r.p)], ["W", 625, r => String(r.w)], ["L", 690, r => String(r.l)], ["T", 755, r => String(r.t)],
    ["NR", 825, r => String(r.nr)], ["Pts", 905, r => String(r.pts)], ["NRR", W - PAD, r => fmtNrr(r.nrr)],
  ];
  g.fillStyle = "#111f3a"; g.fillRect(0, TOP, W, 64);
  text("Team", 100, TOP + 33, 28, "#8aa0c8");
  for (const [h, x] of cols) text(h, x, TOP + 33, 28, "#8aa0c8", 700, "right");

  rows.forEach((r, i) => {
    const y = TOP + 64 + i * ROW, mid = y + ROW / 2 + 1;
    if (i % 2) { g.fillStyle = "#0a1628"; g.fillRect(0, y, W, ROW); }
    text(String(i + 1), PAD, mid, 32, "#8aa0c8");
    text(r.team.name || "Unnamed team", 100, mid, 36, "#ffffff", 700, "left", 410);
    for (const [h, x, val] of cols) text(val(r), x, mid, 34, h === "Pts" ? "#f0c040" : "#ffffff", h === "Pts" || h === "NRR" ? 800 : 500, "right");
  });
  const date = new Date().toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" });
  text(`As of ${date}`, W / 2, H - 38, 26, "#8aa0c8", 500, "center");

  return new Promise((ok, fail) => canvas.toBlob(b => b ? ok(b) : fail(new Error("Could not create the image")), "image/png"));
}
