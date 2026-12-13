import { useState, useEffect } from 'react';
import { T, S } from '../styles';
import { formatTime, uid } from '../data';
import { getEventPublic, sendRSVP } from '../cloud';

const STATUS = [
  { id: "going", label: "I'm Going!", color: "#2E9E6B" },
  { id: "maybe", label: "Maybe", color: "#D4A23A" },
  { id: "no", label: "Can't Make It", color: null },
];
const DONE_TEXT = { going: "You're going! See you there.", maybe: "Got it. Let them know when you're sure.", no: "You'll be missed." };

const TOUR = [
  { n: "1", title: "Tap your name", text: "Find yourself on the guest list. Not there? Type your name." },
  { n: "2", title: "Say if you're coming", text: "One tap: Going, Maybe, or Can't make it. The host sees it right away." },
  { n: "3", title: "Check what you're bringing", text: "If the host gave you something to bring, it shows here. Saying you're going confirms it." },
];

function GuestTour({ onDone }) {
  const [i, setI] = useState(0);
  const step = TOUR[i];
  const last = i === TOUR.length - 1;
  return (
    <div role="dialog" aria-modal="true" aria-label="How this works"
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.82)", zIndex:300, display:"flex", alignItems:"flex-end", justifyContent:"center", padding:16 }}>
      <div style={{ width:"100%", maxWidth:480, background:T.surface, border:`2px solid ${T.accent}`, borderRadius:20, padding:"26px 22px 20px", fontFamily:"var(--font-body)" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <span style={{ color:T.accent, fontSize:12, fontWeight:700, letterSpacing:"3px", textTransform:"uppercase" }}>How this works</span>
          <button onClick={onDone} style={{ background:"none", border:"none", color:T.textMuted, fontSize:15, fontWeight:600, cursor:"pointer", fontFamily:"var(--font-body)" }}>Skip</button>
        </div>
        <div style={{ display:"flex", gap:16, alignItems:"flex-start", minHeight:96 }}>
          <span aria-hidden="true" style={{ width:44, height:44, borderRadius:"50%", background:T.accent, color:"#fff", fontSize:20, fontWeight:900, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{step.n}</span>
          <div>
            <h2 style={{ color:T.text, fontSize:24, fontWeight:800, margin:"4px 0 6px" }}>{step.title}</h2>
            <p style={{ color:T.textMid, fontSize:16, lineHeight:1.5, margin:0 }}>{step.text}</p>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:18 }}>
          <div style={{ display:"flex", gap:6 }} aria-label={`Step ${i + 1} of ${TOUR.length}`}>
            {TOUR.map((_, j) => <span key={j} style={{ width: j === i ? 22 : 8, height:8, borderRadius:4, background: j === i ? T.accent : T.borderHover, transition:"width 0.2s" }} />)}
          </div>
          <button onClick={() => last ? onDone() : setI(i + 1)} style={{ ...S.btn, padding:"12px 26px" }}>{last ? "Got it" : "Next"}</button>
        </div>
      </div>
    </div>
  );
}

const formatDate = (d) => d
  ? new Date(d + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
  : "";

export default function JoinView() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('e');
  const meKey = `gt-me-${code}`;

  const [state, setState] = useState("loading"); // loading | missing | ready
  const [plan, setPlan] = useState(null);
  const [rsvps, setRsvps] = useState([]);
  const [me, setMe] = useState(null); // { id, name }
  const [newName, setNewName] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [changing, setChanging] = useState(false);
  const [showTour, setShowTour] = useState(() => { try { return !localStorage.getItem("gt-tour-seen"); } catch (e) { return false; } });
  const endTour = () => { setShowTour(false); try { localStorage.setItem("gt-tour-seen", "1"); } catch (e) {} };

  const load = async () => {
    try {
      const res = await getEventPublic(code);
      if (!res) { setState("missing"); return null; }
      setPlan(res.data); setRsvps(res.rsvps || []); setState("ready");
      return res;
    } catch (e) { setState("missing"); return null; }
  };

  useEffect(() => {
    load().then(res => {
      if (!res) return;
      const guests = res.data?.guests || [];
      const fromLink = guests.find(g => g.id === params.get('g'));
      if (fromLink) { setMe({ id: fromLink.id, name: fromLink.name }); return; }
      try { const saved = JSON.parse(localStorage.getItem(meKey) || "null"); if (saved) setMe(saved); } catch (e) {}
    });
  }, []);

  const pickMe = (person) => {
    setMe(person);
    try { localStorage.setItem(meKey, JSON.stringify(person)); } catch (e) {}
  };

  const answer = async (status) => {
    setSending(true); setFailed(false);
    try {
      await sendRSVP(code, me.id, me.name, status);
      await load();
      setChanging(false);
    } catch (e) { setFailed(true); }
    setSending(false);
  };

  if (state === "loading") return (
    <div style={{ minHeight:"100vh", background:T.bg, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ color:T.textMuted, fontSize:13, letterSpacing:"1.5px" }}>LOADING...</div>
    </div>
  );
  if (state === "missing") return (
    <div style={{ minHeight:"100vh", background:T.bg, display:"flex", alignItems:"center", justifyContent:"center", padding:24, textAlign:"center" }}>
      <div>
        <h2 style={{ color:T.text, fontSize:24, margin:"0 0 8px" }}>We couldn't find that invite</h2>
        <p style={{ color:T.textMuted }}>Check the link with whoever sent it.</p>
      </div>
    </div>
  );

  const event = plan.event || {};
  const hosts = plan.hosts || [];
  const guests = (plan.guests || []).filter(g => !g.isHost);
  const items = plan.items || [];
  const mine = me ? items.filter(i => i.assignedTo === me.id) : [];
  const myReply = me ? rsvps.find(r => r.guestId === me.id) : null;
  const going = rsvps.filter(r => r.status === "going");

  return (
    <div style={{ minHeight:"100vh", background:T.bg, fontFamily:"var(--font-body)" }}>
      {showTour && <GuestTour onDone={endTour} />}
      <div style={{ background:"#0C0C0C", borderBottom:`2px solid ${T.accent}`, padding:"32px 24px 28px" }}>
        <div style={{ maxWidth:560, margin:"0 auto" }}>
          <div style={{ color:T.accent, fontSize:12, fontWeight:700, letterSpacing:"3px", textTransform:"uppercase", marginBottom:10 }}>
            {["You're invited", event.theme, event.holiday].filter(Boolean).join(" · ")}
          </div>
          <h1 style={{ fontSize:"clamp(32px,9vw,52px)", fontWeight:900, color:T.text, margin:"0 0 14px", lineHeight:1.02 }}>{event.name}</h1>
          <div style={{ display:"flex", flexDirection:"column", gap:4, color:T.textMid, fontSize:16 }}>
            {event.date && <span>{formatDate(event.date)}</span>}
            {formatTime(event) && <span>{formatTime(event)}</span>}
            {event.location && <span>{event.location}</span>}
            {event.address && (
              <a href={`https://maps.google.com/?q=${encodeURIComponent(event.address)}`} target="_blank" rel="noreferrer"
                style={{ color:T.text, textDecoration:"underline" }}>{event.address}</a>
            )}
          </div>
        </div>
      </div>

      <div style={{ maxWidth:560, margin:"0 auto", padding:"28px 24px 48px" }}>
        {!me ? (
          <div style={{ marginBottom:32 }}>
            <p style={{ ...S.label, marginBottom:12 }}>Who are you?</p>
            {guests.length > 0 && (
              <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:16 }}>
                {guests.map(g => (
                  <button key={g.id} onClick={() => pickMe({ id: g.id, name: g.name })}
                    style={{ background:"transparent", color:T.text, border:`2px solid ${T.borderHover}`, borderRadius:999, padding:"10px 18px", fontSize:16, fontWeight:700, fontFamily:"var(--font-body)", cursor:"pointer" }}>
                    {g.name}
                  </button>
                ))}
              </div>
            )}
            <label htmlFor="join-name" style={{ ...S.label, marginBottom:8 }}>{guests.length ? "Not on the list?" : "Your name"}</label>
            <div style={{ display:"flex", gap:8 }}>
              <input id="join-name" style={{ ...S.input, flex:1 }} placeholder="First name or nickname" value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && newName.trim() && pickMe({ id: "new-" + uid(), name: newName.trim() })} />
              <button disabled={!newName.trim()} onClick={() => pickMe({ id: "new-" + uid(), name: newName.trim() })}
                style={{ ...S.btn, opacity: newName.trim() ? 1 : 0.5 }}>That's me</button>
            </div>
          </div>
        ) : (
          <div style={{ marginBottom:28 }}>
            <h2 style={{ fontSize:26, fontWeight:800, color:T.text, margin:"0 0 4px" }}>Hey {me.name}!</h2>
            <button onClick={() => { setMe(null); try { localStorage.removeItem(meKey); } catch (e) {} }}
              style={{ background:"none", border:"none", color:T.textMuted, fontSize:14, padding:0, cursor:"pointer", fontFamily:"var(--font-body)", textDecoration:"underline" }}>
              Not {me.name}?
            </button>
          </div>
        )}

        {me && (myReply && !changing ? (
          <div style={{ marginBottom:32, padding:20, background:T.surface, border:`2px solid ${myReply.status === "going" ? "#2E9E6B" : T.border}`, borderRadius:14, textAlign:"center" }}>
            <p style={{ color: myReply.status === "going" ? "#2E9E6B" : T.text, fontSize:20, fontWeight:800, margin:"0 0 6px" }}>{DONE_TEXT[myReply.status]}</p>
            <p style={{ color:T.textMuted, fontSize:14, margin:"0 0 14px" }}>The host can see your answer.</p>
            <button onClick={() => setChanging(true)} style={{ ...S.ghostBtn, padding:"8px 20px", fontSize:14 }}>Change answer</button>
          </div>
        ) : (
          <div style={{ marginBottom:32 }}>
            <p style={{ ...S.label, marginBottom:12 }}>Are you coming?</p>
            {mine.length > 0 && <p style={{ color:T.textMid, fontSize:15, margin:"-4px 0 12px" }}>Saying you're going confirms what you're bringing.</p>}
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {STATUS.map(s => (
                <button key={s.id} disabled={sending} onClick={() => answer(s.id)}
                  style={s.color
                    ? { ...S.btn, background:s.color, padding:"16px", fontSize:17, width:"100%" }
                    : { ...S.ghostBtn, padding:"16px", fontSize:17, width:"100%" }}>
                  {s.label}
                </button>
              ))}
            </div>
            {failed && <p style={{ color:T.accent, marginTop:10 }}>That didn't go through. Check your signal and try again.</p>}
          </div>
        ))}

        {mine.length > 0 && (
          <div style={{ marginBottom:28 }}>
            <p style={{ ...S.label, marginBottom:12 }}>You're bringing{myReply?.status === "going" ? " \u00b7 confirmed" : ""}</p>
            {mine.map(i => (
              <div key={i.id} style={{ background:T.accentDim, border:`1px solid ${T.accentBorder}`, borderRadius:10, padding:"12px 16px", marginBottom:6, display:"flex", justifyContent:"space-between", color:T.text, fontSize:16 }}>
                <span>{myReply?.status === "going" && <span style={{ color:T.green, fontWeight:800, marginRight:8 }}>{"\u2713"}</span>}{i.name}</span><span style={{ color:T.accent, fontSize:13 }}>{i.category}</span>
              </div>
            ))}
          </div>
        )}

        {hosts.length > 0 && (
          <div style={{ marginBottom:28 }}>
            <p style={{ ...S.label, marginBottom:10 }}>Hosted by</p>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {hosts.map(h => <span key={h.id} style={{ border:`2px solid ${T.accent}`, borderRadius:999, padding:"6px 16px", color:T.text, fontWeight:700 }}>{h.name}</span>)}
            </div>
          </div>
        )}

        <div style={{ marginBottom:28 }}>
          <p style={{ ...S.label, marginBottom:10 }}>Who's going ({going.length})</p>
          {going.length === 0
            ? <p style={{ color:T.textMuted, fontSize:15 }}>Be the first to say yes.</p>
            : <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                {going.map(r => <span key={r.guestId} style={{ background:T.surface, borderRadius:999, padding:"6px 14px", color:T.text, fontSize:15 }}>{r.name}</span>)}
              </div>}
        </div>

        <div style={{ textAlign:"center", paddingTop:20, borderTop:`1px solid ${T.border}` }}>
          <button onClick={() => setShowTour(true)} style={{ display:"block", margin:"0 auto 12px", background:"none", border:"none", color:T.textMuted, fontSize:14, cursor:"pointer", fontFamily:"var(--font-body)", textDecoration:"underline" }}>How this works</button>
          <a href="/?page=rules" style={{ color:T.accent, fontSize:14, letterSpacing:"1.2px", textDecoration:"none" }}>Read the Cookout Rules</a>
        </div>
      </div>
    </div>
  );
}
