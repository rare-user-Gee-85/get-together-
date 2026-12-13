import { useState, useEffect, useCallback, useRef } from 'react';
import { FOOD_STRUCTURE, NON_FOOD, CAT_COLORS_LIGHT, CAT_SYMBOLS, uid, buildRSVPLink, formatTime } from '../data';
import { S, T } from '../styles';
import AddFoodModal from './AddFoodModal';
import InviteModal from './InviteModal';
import HostGuide from './HostGuide';
import ItemList from './ItemList';

const FOOD_TABS = Object.keys(FOOD_STRUCTURE);
const NON_FOOD_TABS = Object.keys(NON_FOOD);
const ALL_TABS = [...FOOD_TABS, ...NON_FOOD_TABS];

// Stripe texture overlay for color blocks
const Stripes = () => (
  <div style={{ position:"absolute", inset:0, overflow:"hidden", pointerEvents:"none" }}>
    {[...Array(12)].map((_,i) => (
      <div key={i} style={{ position:"absolute", left:0, right:0, height:1, background:"rgba(255,255,255,0.1)", top: i*16 }} />
    ))}
  </div>
);

const RSVP_LABEL = { going: "Going", maybe: "Maybe", no: "Can't make it" };
const RSVP_COLOR = { going: "#2E9E6B", maybe: "#D4A23A", no: "#C2B197" };

export default function Dashboard({ event, initialGuests, initialHosts, initialItems, cloud, rsvps = [], syncState, guide = {}, onGuideChange, onDataChange, onReset, user, onSaveWithEmail, onMyEvents }) {
  const [guests, setGuests] = useState(initialGuests?.filter(g => !g.isHost) || []);
  const hosts = initialHosts || [];
  const [items, setItems] = useState(initialItems || []);
  const [newGuest, setNewGuest] = useState("");
  const [activeTab, setActiveTab] = useState("Meat");
  const [showAddFood, setShowAddFood] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showGuestPanel, setShowGuestPanel] = useState(false);
  // First visit after setup: open the guide once.
  const [showGuide, setShowGuide] = useState(() => !guide.seen);
  useEffect(() => { if (!guide.seen && onGuideChange) onGuideChange({ seen: true }); }, []);
  const [savedFlash, setSavedFlash] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [activeNav, setActiveNav] = useState("list");

  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);

  useEffect(() => {
    if (onDataChange) onDataChange({ event, hosts, guests, items });
  }, [guests, items]);

  const flashSaved = useCallback(() => {
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1800);
  }, []);

  useEffect(() => {
    if (items.length > 0 || guests.length > 0) flashSaved();
  }, [items.length, guests.length]);

  const allPeople = [...hosts, ...guests];
  const rsvpFor = (id) => rsvps.find(r => r.guestId === id);
  const goingCount = rsvps.filter(r => r.status === "going").length;
  // People who replied from the group link but aren't on the guest list yet.
  const extraReplies = rsvps.filter(r => !allPeople.some(p => p.id === r.guestId));
  const addFromReply = (r) => setGuests(prev => [...prev, { id: r.guestId, name: r.name, isHost: false }]);
  const RsvpTag = ({ id }) => {
    const r = rsvpFor(id);
    if (!cloud) return null;
    return (
      <span style={{ fontSize:12, fontWeight:700, fontFamily:"var(--font-body)", color: r ? RSVP_COLOR[r.status] : T.textMuted, marginLeft:8 }}>
        {r ? RSVP_LABEL[r.status] : "No reply yet"}
      </span>
    );
  };
  const ExtraReplies = () => extraReplies.length === 0 ? null : (
    <div style={{ marginTop:12 }}>
      <div style={{ ...S.label, marginBottom:6 }}>Replied from the group link</div>
      {extraReplies.map(r => (
        <div key={r.guestId} style={{ background:T.surface, border:"1px solid rgba(255,255,255,0.12)", borderRadius:8, padding:"8px 12px", marginBottom:4, display:"flex", alignItems:"center", justifyContent:"space-between", gap:8 }}>
          <div style={{ fontSize:14, color:T.text }}>{r.name}<span style={{ fontSize:12, fontWeight:700, color:RSVP_COLOR[r.status], marginLeft:8 }}>{RSVP_LABEL[r.status]}</span></div>
          <button onClick={() => addFromReply(r)} style={{ ...S.ghostBtn, padding:"6px 10px", fontSize:12 }}>Add to list</button>
        </div>
      ))}
    </div>
  );
  const broughtCount = items.filter(i => i.brought).length;
  const assignedCount = items.filter(i => i.assignedTo).length;
  const progress = items.length > 0 ? Math.round((broughtCount / items.length) * 100) : 0;

  const addGuest = () => {
    if (!newGuest.trim()) return;
    setGuests(prev => [...prev, { id: uid(), name: newGuest.trim(), isHost: false }]);
    setNewGuest("");
  };
  const removeGuest = (id) => {
    setGuests(prev => prev.filter(g => g.id !== id));
    setItems(prev => prev.map(i => i.assignedTo === id ? { ...i, assignedTo: null } : i));
  };
  const addManyItems = (newItems) => {
    setItems(prev => [...prev, ...newItems.map(i => ({ id: uid(), name: i.name, category: i.category, assignedTo: null, brought: false }))]);
    setShowAddFood(false);
  };
  const addNonFood = (name, category) => {
    setItems(prev => [...prev, { id: uid(), name, category, assignedTo: null, brought: false }]);
  };
  const assignItem = (itemId, guestId) => {
    setItems(prev => prev.map(i => i.id === itemId ? { ...i, assignedTo: guestId || null } : i));
  };
  const toggleBrought = (id) => setItems(prev => prev.map(i => i.id === id ? { ...i, brought: !i.brought } : i));
  const removeItem = (id) => setItems(prev => prev.filter(i => i.id !== id));
  const hostCoverCategory = (hostId, category) => {
    setItems(prev => {
      const catItems = prev.filter(i => i.category === category);
      const allCovered = catItems.length > 0 && catItems.every(i => i.assignedTo === hostId);
      return prev.map(i => i.category !== category ? i : { ...i, assignedTo: allCovered ? null : hostId });
    });
  };

  const isFood = FOOD_TABS.includes(activeTab);
  const visibleItems = items.filter(i => i.category === activeTab);
  const activeCatColor = CAT_COLORS_LIGHT[activeTab] || T.accent;
  const activeCatSymbol = CAT_SYMBOLS[activeTab] || "O";

  const formatDate = (d) => d ? new Date(d+"T00:00:00").toLocaleDateString("en-US",{weekday:"short",month:"long",day:"numeric"}) : null;

  const buildPDFHTML = () => {
    const getGuest = (id) => allPeople.find(g => g.id === id);
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${event.name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>*{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}body{font-family:Jost,Helvetica,Arial,sans-serif;background:#FBF6EE;color:#0C0C0C;padding:40px;max-width:800px;margin:0 auto;font-weight:500;}
.header{background:#0C0C0C;padding:30px 32px;margin-bottom:28px;border-radius:6px;}
.header h1{color:#F5E6D0;font-size:40px;font-weight:900;line-height:1.05;letter-spacing:-0.5px;}
.header .kicker{color:#C84B31;font-size:12px;font-weight:700;letter-spacing:3px;text-transform:uppercase;margin-bottom:10px;}
.header .rule{height:2px;background:#C84B31;width:64px;margin:14px 0;}
.header .meta{color:#E6D5BC;font-size:14px;font-weight:500;line-height:1.6;}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:24px;}
.stat{border:2px solid #0C0C0C;border-radius:999px;padding:10px;text-align:center;}.stat-num{font-size:22px;color:#C84B31;font-weight:800;}.stat-label{font-size:11px;font-weight:700;letter-spacing:2px;color:#444;text-transform:uppercase;}
.cat-header{display:flex;align-items:center;gap:10px;margin:24px 0 6px;padding-bottom:6px;border-bottom:2px solid currentColor;}
.cat-symbol{font-size:18px;font-weight:900;}.cat-name{font-size:13px;font-weight:800;letter-spacing:3px;text-transform:uppercase;}
.item{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid #E3D8C6;break-inside:avoid;}
.check{width:20px;height:20px;border:2px solid #0C0C0C;border-radius:4px;flex-shrink:0;}
.item-name{flex:1;font-size:15px;}.item-tag{font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;color:#fff;}
.footer{margin-top:32px;text-align:center;font-size:11px;font-weight:600;letter-spacing:3px;color:#777;border-top:1px solid #E3D8C6;padding-top:14px;text-transform:uppercase;}
@media print{body{padding:0;background:#fff;}}
</style></head><body>
<div class="header"><div class="kicker">${["Get Together",event.theme,event.holiday].filter(Boolean).join(" · ")}</div><h1>${event.name}</h1><div class="rule"></div><div class="meta">${[event.date?formatDate(event.date):"",formatTime(event)].filter(Boolean).join(" · ")}</div><div class="meta">${[event.location,event.address].filter(Boolean).join(" · ")}</div></div>
<div class="stats"><div class="stat"><div class="stat-num">${allPeople.length}</div><div class="stat-label">Guests</div></div><div class="stat"><div class="stat-num">${items.length}</div><div class="stat-label">Items</div></div><div class="stat"><div class="stat-num">${assignedCount}</div><div class="stat-label">Assigned</div></div><div class="stat"><div class="stat-num">${progress}%</div><div class="stat-label">Ready</div></div></div>
${ALL_TABS.map(cat=>{const ci=items.filter(i=>i.category===cat);if(!ci.length)return "";const color=CAT_COLORS_LIGHT[cat]||"#C84B31";const sym=CAT_SYMBOLS[cat]||"O";return `<div class="cat-header" style="color:${color}"><span class="cat-symbol">${sym}</span><span class="cat-name">${cat}</span></div>${ci.map(item=>{const g=item.assignedTo?getGuest(item.assignedTo):null;return `<div class="item"><div class="check"></div><div class="item-name">${item.name}</div>${g?`<span class="item-tag" style="background:${color}">${g.name}</span>`:""}</div>`;}).join("")}`;}).join("")}
<div class="footer">Made with Get Together · gettogether.rare-user.com · RARE User</div>
</body></html>`;
  };

  const exportPDF = () => {
    const html = buildPDFHTML();
    const blob = new Blob([html],{type:"text/html"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${event.name.replace(/\s+/g,"-")}-cookout.html`; a.click();
    URL.revokeObjectURL(url);
  };

  const getPDFDataURL = () => {
    const html = buildPDFHTML();
    const encoded = btoa(unescape(encodeURIComponent(html)));
    return `data:text/html;base64,${encoded}`;
  };

  // Escape key for Dashboard modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showResetConfirm) setShowResetConfirm(false);
        else if (showGuestPanel) setShowGuestPanel(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showResetConfirm, showGuestPanel]);

  // SHARED MODALS
  const Modals = () => (<>
    {showAddFood && <AddFoodModal onAddMany={addManyItems} onClose={() => setShowAddFood(false)} />}
    {showGuide && <HostGuide event={event} peopleCount={allPeople.length} guide={guide}
      onToggle={(patch) => onGuideChange && onGuideChange(patch)}
      onClose={() => setShowGuide(false)}
      onOpenInvite={() => { setShowGuide(false); setShowInvite(true); }} />}
    {showInvite && <InviteModal event={event} guests={allPeople} items={items} hosts={hosts} cloud={cloud} pdfDataURL={getPDFDataURL()} onClose={() => setShowInvite(false)} />}
    {showResetConfirm && (
      <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:500, padding:16 }} onClick={() => setShowResetConfirm(false)}>
        <div role="alertdialog" aria-label="Confirm reset" style={{ background:T.bg, border:"1px solid rgba(255,255,255,0.2)", borderRadius:16, padding:32, maxWidth:340, width:"100%", textAlign:"center" }} onClick={e => e.stopPropagation()}>
          <h3 style={{ fontWeight:600, fontSize:20, margin:"0 0 10px", color:T.text }}>Start Over?</h3>
          <p style={{ color:T.textMuted, fontSize:15, margin:"0 0 24px", lineHeight:1.7 }}>This clears all event data. Save your PDF first if needed.</p>
          <div style={{ display:"flex", gap:10 }}>
            <button onClick={() => setShowResetConfirm(false)} style={{ ...S.ghostBtn, flex:1 }}>Cancel</button>
            <button onClick={onReset} style={{ ...S.btn, flex:1, background:"#E0533F" }}>Clear All</button>
          </div>
        </div>
      </div>
    )}
    {showGuestPanel && (
      <div style={{ position:"fixed", inset:0, zIndex:400, display:"flex", flexDirection:"column", justifyContent:"flex-end" }}>
        <div onClick={() => setShowGuestPanel(false)} style={{ flex:1, background:"rgba(0,0,0,0.5)" }} />
        <div role="dialog" aria-label="Guest list" style={{ background:T.bg, borderRadius:"16px 16px 0 0", padding:24, maxHeight:"72vh", overflowY:"auto", borderTop:"1px solid rgba(255,255,255,0.14)" }}>
          <div style={{ width:36, height:4, background:"rgba(255,255,255,0.2)", borderRadius:2, margin:"0 auto 20px" }} />
          <h3 style={{ fontWeight:600, fontSize:20, color:T.text, margin:"0 0 16px" }}>Guest List</h3>
          {hosts.map(h => (
            <div key={h.id} style={{ background:T.accentDim, border:"1px solid rgba(200,75,49,0.2)", borderRadius:8, padding:"10px 14px", marginBottom:6 }}>
              <div style={{ fontSize:15, color:T.text }}>Host: {h.name}</div>
              <div style={{ fontSize:12, color:T.accent, fontFamily:"var(--font-body)", marginTop:2 }}>{items.filter(i=>i.assignedTo===h.id).length} items</div>
            </div>
          ))}
          {guests.map(g => (
            <div key={g.id} style={{ background:T.surface, border:"1px solid rgba(255,255,255,0.12)", borderRadius:8, padding:"10px 14px", marginBottom:6, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <div>
                <div style={{ fontSize:15, color:T.text }}>{g.name}<RsvpTag id={g.id} /></div>
                <div style={{ fontSize:12, color:T.textMuted, fontFamily:"var(--font-body)", marginTop:2 }}>{items.filter(i=>i.assignedTo===g.id).length} items</div>
              </div>
              <button onClick={() => removeGuest(g.id)} aria-label={`Remove ${g.name}`} style={{ background:"none", border:"none", color:"#C2B197", cursor:"pointer", fontSize:22, padding:0 }}>&times;</button>
            </div>
          ))}
          <div style={{ display:"flex", gap:8, marginTop:12 }}>
            <input aria-label="Add a guest" style={{ ...S.input, flex:1, fontSize:15 }} placeholder="Add guest..." value={newGuest}
              onChange={e => setNewGuest(e.target.value)} onKeyDown={e => e.key==="Enter" && addGuest()} />
            <button onClick={addGuest} aria-label="Add guest" style={{ ...S.btn, padding:"12px 16px" }}>+</button>
          </div>
          <ExtraReplies />
          <button onClick={() => setShowGuestPanel(false)} style={{ ...S.ghostBtn, width:"100%", marginTop:12 }}>Done</button>
        </div>
      </div>
    )}
  </>);

  // Nudge to save the event to an email (only when it's in the cloud and nobody's signed in).
  const [hideSave, setHideSave] = useState(false);
  const SaveBanner = () => (!cloud || user || hideSave) ? null : (
    <div style={{ display:"flex", alignItems:"center", gap:12, background:T.surface, border:`1px solid ${T.accentBorder}`, borderRadius:12, padding:"12px 14px", margin:"12px 16px 0" }}>
      <div style={{ flex:1 }}>
        <div style={{ color:T.text, fontSize:15, fontWeight:700 }}>Don't lose this event</div>
        <div style={{ color:T.textMuted, fontSize:13 }}>Save it to your email. No password.</div>
      </div>
      <button onClick={onSaveWithEmail} style={{ ...S.btn, padding:"10px 14px", fontSize:14 }}>Save</button>
      <button onClick={() => setHideSave(true)} aria-label="Hide" style={{ background:"none", border:"none", color:T.textMuted, fontSize:22, cursor:"pointer", padding:0 }}>&times;</button>
    </div>
  );

  // COLOR BLOCK HEADER (shared)
  const ColorBlockHeader = ({ compact }) => (
    <header style={{ background:activeCatColor, position:"relative", overflow:"hidden", padding: compact ? "14px 16px" : "20px 16px", textAlign:"center" }}>
      <Stripes />
      <div style={{ position:"absolute", right:-8, top:-8, fontSize:compact?80:120, fontFamily:"var(--font-body)", fontWeight:"bold", color:"rgba(255,255,255,0.1)", lineHeight:1, userSelect:"none" }}>
        {activeCatSymbol}
      </div>
      <div style={{ position:"relative" }}>
        <div>
          <div style={{ fontFamily:"var(--font-body)", fontSize:12, letterSpacing:"1.5px", color:"#F5E6D0", marginBottom:compact?4:6 }}>GET TOGETHER</div>
          <div style={{ fontFamily:"var(--font-body)", color:"#F5E6D0", fontSize: compact?20:24, fontWeight:600 }}>{event.name}</div>
          {!compact && event.date && <div style={{ color:"#F5E6D0", fontSize:13, fontFamily:"var(--font-body)", marginTop:2 }}>{formatDate(event.date)}{formatTime(event)?` - ${formatTime(event)}`:""}{event.location?` - ${event.location}`:""}</div>}
          {!compact && event.address && <div style={{ color:"#F5E6D0", fontSize:12, fontFamily:"var(--font-body)", marginTop:1 }}>{event.address}</div>}
        </div>
        <div style={{ display:"flex", gap:6, justifyContent:"center", marginTop:compact?4:8 }}>
          <button onClick={() => setShowGuestPanel(true)} aria-label={`Guest list - ${allPeople.length} people`} title="Guest List" style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:8, padding:"8px 12px", color:"#fff", fontSize:13, cursor:"pointer", fontFamily:"var(--font-body)" }}>
            {allPeople.length} guests
          </button>
          <button onClick={() => setShowInvite(true)} aria-label="Send invites" title="Send Invites" style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:8, padding:"8px 12px", color:"#fff", fontSize:13, cursor:"pointer", fontFamily:"var(--font-body)" }}>Invite</button>
          <button onClick={() => setShowGuide(true)} aria-label="Open the host guide" title="Host Guide" style={{ background:"#0C0C0C", border:"none", borderRadius:8, padding:"8px 12px", color:"#F5E6D0", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"var(--font-body)" }}>Host Guide</button>
          {user && <button onClick={onMyEvents} aria-label="My events" title="My Events" style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:8, padding:"8px 12px", color:"#fff", fontSize:13, cursor:"pointer", fontFamily:"var(--font-body)" }}>My Events</button>}
        </div>
      </div>
      {!compact && items.length > 0 && (
        <div style={{ position:"relative", marginTop:10 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
            {[{l:"GUESTS",v:allPeople.length},...(cloud?[{l:"GOING",v:goingCount}]:[]),{l:"ITEMS",v:items.length},{l:"CLAIMED",v:assignedCount},{l:"NEEDED",v:items.length-assignedCount}].map(s => (
              <div key={s.l} style={{ textAlign:"center" }}>
                <div style={{ fontSize:18, fontWeight:"bold", color:"#F5E6D0" }}>{s.v}</div>
                <div style={{ fontSize:12, color:"#F5E6D0", fontFamily:"var(--font-body)", letterSpacing:"1px" }}>{s.l}</div>
              </div>
            ))}
          </div>
          <div style={{ height:3, background:"rgba(255,255,255,0.28)", borderRadius:2 }}>
            <div style={{ height:"100%", width:`${progress}%`, background:"rgba(255,255,255,0.6)", borderRadius:2, transition:"width 0.5s" }} />
          </div>
          {(savedFlash || syncState === "offline") && <div style={{ position:"absolute", right:0, top:-18, fontSize:12, color:"#F5E6D0", fontFamily:"var(--font-body)" }}>{syncState === "offline" ? "SAVED ON THIS PHONE ONLY" : cloud ? "SAVED TO CLOUD" : "SAVED"}</div>}
        </div>
      )}
    </header>
  );

  // TAB BARS
  const TabScroll = () => (
    <nav aria-label="Category tabs" style={{ background:T.bg, borderBottom:"1px solid rgba(255,255,255,0.12)" }}>
      <div role="tablist" style={{ display:"flex", overflowX:"auto", scrollbarWidth:"none", padding:"0 8px" }}>
        {ALL_TABS.map(t => {
          const color = CAT_COLORS_LIGHT[t];
          const isActive = activeTab === t;
          const count = items.filter(i => i.category === t).length;
          return (
            <button key={t} role="tab" aria-selected={isActive} aria-label={`${t} - ${count} items`} onClick={() => setActiveTab(t)} style={{
              flexShrink:0, padding:"12px 14px", background:"none", border:"none",
              borderBottom: isActive ? `3px solid ${color}` : "3px solid transparent",
              color: isActive ? color : T.textMuted,
              cursor:"pointer", fontSize:13, fontFamily:"var(--font-body)",
              letterSpacing:"1px", display:"flex", alignItems:"center", gap:5,
              whiteSpace:"nowrap",
            }}>
              {t}
              {count > 0 && <span style={{ background:color, color:"#fff", fontSize:12, borderRadius:10, padding:"1px 5px" }}>{count}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );

  // QUICK ADD ROW
  const QuickAdd = () => {
    if (isFood) return (
      <div style={{ padding:"10px 16px", background:T.surface, borderBottom:"1px solid rgba(255,255,255,0.08)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontSize:13, fontFamily:"var(--font-body)", color:T.textMuted, letterSpacing:"1px" }}>
          {CAT_SYMBOLS[activeTab]} {activeTab.toUpperCase()}
        </span>
        <button onClick={() => setShowAddFood(true)} style={{ ...S.btn, padding:"8px 16px", fontSize:13, background:activeCatColor }}>
          + Add Item
        </button>
      </div>
    );
    const suggestions = NON_FOOD[activeTab]?.items.filter(s => !items.some(i => i.category === activeTab && i.name === s)) || [];
    return (
      <div style={{ borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ display:"flex", overflowX:"auto", gap:6, padding:"10px 16px", scrollbarWidth:"none" }}>
          {suggestions.map(s => (
            <button key={s} onClick={() => addNonFood(s, activeTab)} style={{
              flexShrink:0, background:T.surface, border:"1px solid rgba(255,255,255,0.14)",
              borderRadius:16, padding:"7px 14px", color:T.textMid, cursor:"pointer", fontSize:13, whiteSpace:"nowrap",
            }}>+ {s}</button>
          ))}
        </div>
      </div>
    );
  };

  // BOTTOM NAV
  const BottomNav = () => (
    <nav aria-label="Main navigation" style={{ position:"fixed", bottom:0, left:0, right:0, background:T.bg, borderTop:"1px solid rgba(255,255,255,0.14)", display:"flex", zIndex:200 }}>
      {[
        { id:"list", label:"LIST" },
        { id:"guests", label:"GUESTS" },
        { id:"invite", label:"INVITE" },
        { id:"reset", label:"RESET" },
      ].map(({ id, label }) => (
        <button key={id} onClick={() => {
          if (id === "guests") setShowGuestPanel(true);
          else if (id === "invite") setShowInvite(true);
          else if (id === "reset") setShowResetConfirm(true);
          else { setActiveNav(id); exportPDF(); }
        }} style={{
          flex:1, background:"none", border:"none", padding:"12px 4px 10px",
          color: id === "reset" ? T.textMid : (activeNav === id ? T.accent : T.textMuted),
          cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3,
        }}>
          <span style={{ fontSize:12, fontFamily:"var(--font-body)", letterSpacing:"1.2px", fontWeight:"bold" }}>{label}</span>
        </button>
      ))}
    </nav>
  );

  // MOBILE
  if (isMobile) return (
    <div style={{ minHeight:"100vh", background:T.bg, paddingBottom:80 }}>
      <Modals />
      <div style={{ position:"sticky", top:0, zIndex:100 }}>
        <ColorBlockHeader compact={false} />
        <TabScroll />
      </div>
      <SaveBanner />
      <QuickAdd />
      <div id="main-content" style={{ padding:"16px 16px 0" }}>
        <ItemList
          items={visibleItems} guests={allPeople} hosts={hosts} category={activeTab}
          onToggleBrought={toggleBrought} onAssign={assignItem} onRemove={removeItem}
          onHostCoverCategory={(hostId) => hostCoverCategory(hostId, activeTab)}
        />
      </div>
      <BottomNav />
    </div>
  );

  // DESKTOP
  return (
    <div style={{ minHeight:"100vh", background:T.bg }}>
      <Modals />
      <div style={{ position:"sticky", top:0, zIndex:100 }}>
        <ColorBlockHeader compact={false} />
        <TabScroll />
      </div>
      <SaveBanner />

      <div style={{ maxWidth:1080, margin:"0 auto", padding:"20px 16px", display:"grid", gridTemplateColumns:"240px 1fr", gap:24 }}>
        {/* Sidebar */}
        <aside>
          {/* Guest list */}
          <div style={{ background:T.surface, border:"1px solid rgba(255,255,255,0.12)", borderRadius:12, padding:16, marginBottom:16 }}>
            <p style={{ ...S.label, margin:"0 0 10px" }}>Guest List</p>
            {hosts.map(h => (
              <div key={h.id} style={{ background:T.accentDim, border:"1px solid rgba(200,75,49,0.15)", borderRadius:8, padding:"8px 12px", marginBottom:4 }}>
                <div style={{ fontSize:14, color:T.text }}>Host: {h.name}</div>
                <div style={{ fontSize:12, color:T.accent, fontFamily:"var(--font-body)", marginTop:2 }}>{items.filter(i=>i.assignedTo===h.id).length} items</div>
              </div>
            ))}
            {guests.map(g => (
              <div key={g.id} style={{ background:T.bg, border:"1px solid rgba(255,255,255,0.12)", borderRadius:8, padding:"8px 12px", marginBottom:4, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                <div>
                  <div style={{ fontSize:14, color:T.text }}>{g.name}<RsvpTag id={g.id} /></div>
                  <div style={{ fontSize:12, color:T.textMuted, fontFamily:"var(--font-body)", marginTop:2 }}>{items.filter(i=>i.assignedTo===g.id).length} items</div>
                </div>
                <button onClick={() => removeGuest(g.id)} aria-label={`Remove ${g.name}`} style={{ background:"none", border:"none", color:"#C2B197", cursor:"pointer", fontSize:18, padding:0 }}>&times;</button>
              </div>
            ))}
            <div style={{ display:"flex", gap:6, marginTop:8 }}>
              <input aria-label="Add a guest" style={{ ...S.input, flex:1, padding:"8px 10px", fontSize:14 }} placeholder="Add guest..."
                value={newGuest} onChange={e => setNewGuest(e.target.value)} onKeyDown={e => e.key==="Enter" && addGuest()} />
              <button onClick={addGuest} style={{ ...S.btn, padding:"8px 12px", background:activeCatColor }}>+</button>
            </div>
            <ExtraReplies />
          </div>

          {/* Quick add for non-food */}
          {!isFood && NON_FOOD[activeTab] && (
            <div style={{ background:T.surface, border:"1px solid rgba(255,255,255,0.12)", borderRadius:12, padding:16 }}>
              <p style={{ ...S.label, margin:"0 0 10px" }}>Quick Add</p>
              {NON_FOOD[activeTab].items.filter(s => !items.some(i => i.category === activeTab && i.name === s)).map(s => (
                <button key={s} onClick={() => addNonFood(s, activeTab)} style={{
                  width:"100%", background:T.bg, border:"1px solid rgba(255,255,255,0.12)",
                  borderRadius:8, padding:"9px 12px", color:T.textMid, cursor:"pointer",
                  textAlign:"left", fontSize:14, marginBottom:4,
                }}>+ {s}</button>
              ))}
            </div>
          )}

          {/* Actions */}
          <div style={{ marginTop:16, display:"flex", flexDirection:"column", gap:8 }}>
            <button onClick={() => setShowInvite(true)} style={{ ...S.btn, background:activeCatColor, padding:"11px", textAlign:"center" }}>Invite Guests</button>
            <button onClick={exportPDF} style={{ ...S.ghostBtn, padding:"11px", textAlign:"center" }}>Save PDF</button>
            <button onClick={() => setShowResetConfirm(true)} style={{ ...S.ghostBtn, padding:"11px", textAlign:"center", color:T.textMid }}>Reset</button>
          </div>
        </aside>

        {/* Main */}
        <main id="main-content">
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ background:activeCatColor, width:40, height:40, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, color:"#fff", fontWeight:"bold" }}>
                {activeCatSymbol}
              </div>
              <div>
                <h2 style={{ margin:0, fontSize:22, fontWeight:600, color:T.text }}>{activeTab}</h2>
                <div style={{ fontSize:12, fontFamily:"var(--font-body)", color:T.textMuted, letterSpacing:"1.2px" }}>{visibleItems.length} ITEMS</div>
              </div>
            </div>
            {isFood && <button onClick={() => setShowAddFood(true)} style={{ ...S.btn, background:activeCatColor, padding:"10px 20px" }}>+ Add Item</button>}
          </div>
          <ItemList
            items={visibleItems} guests={allPeople} hosts={hosts} category={activeTab}
            onToggleBrought={toggleBrought} onAssign={assignItem} onRemove={removeItem}
            onHostCoverCategory={(hostId) => hostCoverCategory(hostId, activeTab)}
          />
        </main>
      </div>
    </div>
  );
}
