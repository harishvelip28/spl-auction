import React, { useState } from "react";
import type { Player, AuctionConfig } from "../types";
import { fmt, normPlayer } from "../utils";
import { shrinkLogo } from "../logo";
import { PhotoAvatar } from "./PhotoAvatar";

/** Add a new player, or (with `player`) edit one already in the auction: fix a blank photo,
    a misspelt name, a wrong role and so on. `priceLocked` keeps the base price as it is
    (the player is sold, or bids are open on them). */
export function AddPlayerModal({ nextSerial, config, player, priceLocked, onAdd, onClose }: {
  nextSerial: number; config: AuctionConfig; player?: Player; priceLocked?: boolean;
  onAdd:(p:Player)=>void; onClose:()=>void;
}) {
  const editing = !!player;
  const [form, setForm] = useState(() => ({
    name: player?.name ?? "", mobile: player?.mobile ?? "",
    role: player?.role ?? "Batsman", batting: player?.batting ?? "Right Hand", bowling: player?.bowling ?? "N/A",
    city: player && player.city !== "—" ? player.city : "", state: player && player.state !== "—" ? player.state : "",
    basePrice: String(player?.basePrice ?? config.rules.defaultBasePrice),
    photo: player?.photo ?? "", availabilityUncertain: player?.availabilityUncertain ?? false,
  }));
  const [photoTab, setPhotoTab] = useState<"upload"|"url">(() => player?.photo && !player.photo.startsWith("data:") ? "url" : "upload");
  const set = <K extends keyof typeof form>(k:K, v:(typeof form)[K]) => setForm(f=>({...f,[k]:v}));
  // Unsold rounds can drop a player below the default base price: editing keeps that allowed.
  const minBase = Math.min(config.rules.defaultBasePrice, player?.basePrice ?? config.rules.defaultBasePrice);

  // Uploaded photos are shrunk so they stay light in browser storage.
  const readPhoto = (f?: File) => {
    if (!f || !f.type.startsWith("image/")) { if (f) alert("Please choose an image file."); return; }
    shrinkLogo(f, 480).then(d => set("photo", d)).catch(() => alert("Couldn't read that image."));
  };

  const submit = () => {
    if (!form.name.trim()) { alert("Player name is required."); return; }
    const bp = Math.max(minBase, parseInt(form.basePrice,10)||minBase);
    const details = { name:form.name.trim(), mobile:form.mobile.trim(), role:form.role, batting:form.batting, bowling:form.bowling,
      city:form.city.trim()||"—", state:form.state.trim()||"—", photo:form.photo.trim(), availabilityUncertain:form.availabilityUncertain };
    if (player) {
      const price = priceLocked || bp === player.basePrice ? {} : { basePrice:bp, currentBid:bp };
      onAdd({ ...player, ...details, ...price });
    } else {
      onAdd(normPlayer({ serialNo:nextSerial, ...details, basePrice:bp, currentBid:bp, manuallyAdded:true, status:"available" }, nextSerial, config.rules.defaultBasePrice));
    }
    onClose();
  };
  const inp: React.CSSProperties = { width:"100%", background:"#0a1428", border:"1px solid #1a2d50", borderRadius:7, padding:"9px 12px", fontSize:16, color:"#fff", outline:"none" };
  const lbl: React.CSSProperties = { fontSize:13, color:"#6a80aa", marginBottom:5, display:"block", textTransform:"uppercase", letterSpacing:".5px", fontWeight:600 };

  // Keep a role/bowling value from the sheet selectable even if it isn't one of ours.
  const opts = (list: string[], v: string) => (list.includes(v) ? list : [v, ...list]).map(o => <option key={o}>{o}</option>);

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.88)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1100 }}>
      <div style={{ background:"#07101e", border:"1px solid #1a2d50", borderRadius:16, width:"min(95vw,520px)", maxHeight:"92vh", display:"flex", flexDirection:"column", overflow:"hidden" }}>
        <div style={{ background:"#0a1528", padding:"16px 22px", display:"flex", alignItems:"center", justifyContent:"space-between", borderBottom:"1px solid #1a2d50" }}>
          <span style={{ fontSize:20, fontWeight:800, color:"#f0c040" }}>{editing ? `Edit Player #${player!.serialNo}` : "Add Player"}</span>
          <button onClick={onClose} style={{ background:"none", border:"none", color:"#4a6080", fontSize:24, cursor:"pointer" }}>✕</button>
        </div>
        <div style={{ overflowY:"auto", padding:22, display:"flex", flexDirection:"column", gap:16 }}>
          <div><label style={lbl}>Name *</label><input style={inp} value={form.name} placeholder="Full name" onChange={e=>set("name",e.target.value)} /></div>
          <div><label style={lbl}>Phone Number</label><input style={inp} value={form.mobile} placeholder="Mobile number" onChange={e=>set("mobile",e.target.value)} /></div>
          <label style={{ display:"flex", alignItems:"flex-start", gap:10, background:"#060e1b", border:"1px solid #1a2d50", borderRadius:8, padding:"12px 14px", cursor:"pointer" }}>
            <input type="checkbox" checked={form.availabilityUncertain} onChange={e=>set("availabilityUncertain",e.target.checked)} style={{ marginTop:3 }} />
            <span>
              <span style={{ display:"block", fontSize:16, color:"#fff", fontWeight:600 }}>May or may not be playing</span>
              <span style={{ display:"block", fontSize:14, color:"#4a6080", marginTop:3 }}>Adds a marker throughout the auction and roster views.</span>
            </span>
          </label>
          <div style={{ display:"flex", gap:12 }}>
            <div style={{ flex:1 }}><label style={lbl}>Role</label><select style={{ ...inp, cursor:"pointer" }} value={form.role} onChange={e=>set("role",e.target.value)}>{opts(["Batsman","Bowler","All-Rounder","Wicket Keeper"], form.role)}</select></div>
            <div style={{ flex:1 }}><label style={lbl}>Batting</label><select style={{ ...inp, cursor:"pointer" }} value={form.batting} onChange={e=>set("batting",e.target.value)}>{opts(["Right Hand","Left Hand"], form.batting)}</select></div>
          </div>
          <div><label style={lbl}>Bowling</label><select style={{ ...inp, cursor:"pointer" }} value={form.bowling} onChange={e=>set("bowling",e.target.value)}>{opts(["N/A","Right Arm Fast","Left Arm Fast","Right Arm Spin","Left Arm Spin"], form.bowling)}</select></div>
          <div style={{ display:"flex", gap:12 }}>
            <div style={{ flex:1 }}><label style={lbl}>City</label><input style={inp} value={form.city} placeholder="City" onChange={e=>set("city",e.target.value)} /></div>
            <div style={{ flex:1 }}><label style={lbl}>State</label><input style={inp} value={form.state} placeholder="State" onChange={e=>set("state",e.target.value)} /></div>
          </div>
          <div>
            <label style={lbl}>Base Price (₹) — min {fmt(minBase)}</label>
            <input type="number" style={{ ...inp, opacity:priceLocked?.5:1 }} value={form.basePrice} min={minBase} step={config.rules.bidStep} disabled={priceLocked} onChange={e=>set("basePrice",e.target.value)} />
            {priceLocked && <div style={{ fontSize:13, color:"#4a6080", marginTop:5 }}>
              {player?.status === "sold" ? "Already sold — the base price can't change now." : "Bids are open on this player — retract them to change the base price."}
            </div>}
          </div>
          <div>
            <label style={lbl}>Photo (optional)</label>
            <div style={{ display:"flex", marginBottom:10, border:"1px solid #1a2d50", borderRadius:8, overflow:"hidden" }}>
              {(["upload","url"] as const).map(t => (
                <button key={t} onClick={()=>setPhotoTab(t)}
                  style={{ flex:1, padding:"7px 0", border:"none", cursor:"pointer", fontSize:14, fontWeight:700, background:photoTab===t?"#1a2d50":"transparent", color:photoTab===t?"#90a4d4":"#4a6080" }}>
                  {t==="upload"?"📁 Upload":"🔗 URL"}
                </button>
              ))}
            </div>
            {photoTab==="upload" ? (
              <label style={{ display:"block", cursor:"pointer" }}
                onDragOver={e=>e.preventDefault()}
                onDrop={e=>{ e.preventDefault(); readPhoto(e.dataTransfer.files?.[0]); }}>
                <div style={{ border:"2px dashed #1a2d50", borderRadius:8, padding:"20px 12px", textAlign:"center", color:"#4a6080", fontSize:15, background:"#060e1b" }}>
                  {form.photo ? "Click or drop an image to replace the photo" : "Click or drag & drop an image"}
                </div>
                <input type="file" accept="image/*" style={{ display:"none" }} onChange={e=>{ readPhoto(e.target.files?.[0]); e.target.value=""; }} />
              </label>
            ) : (
              <input style={inp} value={form.photo.startsWith("data:") ? "" : form.photo} placeholder="Paste Google Drive or image URL" onChange={e=>set("photo",e.target.value)} />
            )}
            {form.photo && (
              <div style={{ display:"flex", alignItems:"center", gap:14, marginTop:10 }}>
                <PhotoAvatar key={form.photo} photo={form.photo} name={form.name || "?"} size={84} />
                <button onClick={()=>set("photo","")}
                  style={{ padding:"7px 14px", border:"1px solid #2a1010", borderRadius:8, fontSize:14, cursor:"pointer", fontWeight:700, background:"transparent", color:"#a05050" }}>
                  Remove photo
                </button>
              </div>
            )}
          </div>
        </div>
        <div style={{ padding:"14px 22px", borderTop:"1px solid #1a2d50", background:"#0a1528", display:"flex", justifyContent:"flex-end", gap:10 }}>
          <button onClick={onClose} style={{ padding:"9px 18px", border:"1px solid #1a2d50", borderRadius:8, fontSize:16, cursor:"pointer", fontWeight:700, background:"transparent", color:"#6a80aa" }}>Cancel</button>
          <button onClick={submit} style={{ padding:"9px 22px", border:"none", borderRadius:8, fontSize:16, cursor:"pointer", fontWeight:800, background:"#f0c040", color:"#050a14" }}>{editing ? "Save Changes" : "Add to Auction"}</button>
        </div>
      </div>
    </div>
  );
}
