import { useState } from 'react';
import { T, S } from '../styles';
import { formatTime } from '../data';

// Each step has a timing relative to the event date (days before).
const STEPS = [
  { id: "basics", title: "Lock the basics", days: null, when: "Done at setup",
    tips: ["Date, time and place are set.", "Pick a rain plan now: canopy, garage, or a backup date."] },
  { id: "crew", title: "Build your guest list", days: 28,
    tips: ["Add everyone you're inviting, even the maybes.", "Count kids too. They eat less, but they still need plates."] },
  { id: "invite", title: "Send the invite", days: 21,
    tips: ["Open Invite and send the group link in the family text.", "Everyone taps their name and answers. You'll see replies on your guest list."] },
  { id: "menu", title: "Plan the menu", days: 14, menu: true,
    tips: ["Use the amounts below as a starting point.", "Add each dish on the dashboard so nothing gets doubled up."] },
  { id: "assign", title: "Hand out the dishes", days: 10,
    tips: ["Assign sides, desserts and drinks to guests.", "Keep the meat and the grill with the host so the main event is covered."] },
  { id: "replies", title: "Check who's coming", days: 7,
    tips: ["Open the guest list and look for “No reply yet.”", "Send those people a quick personal text with their link."] },
  { id: "shop", title: "Shop and borrow", days: 3,
    tips: ["Buy plates, cups, foil, charcoal and trash bags.", "Line up tables, chairs, coolers and a canopy if you need to borrow them."] },
  { id: "daybefore", title: "The day before", days: 1,
    tips: ["Season or marinate the meat.", "Chill the drinks and freeze extra water bottles.", "Resend the link so everyone sees what they're bringing."] },
  { id: "setup", title: "Setup", days: 0, setup: true,
    tips: ["Tables, chairs and shade go up first.", "Coolers get ice, trash bags go out, music gets tested.", "Light the grill 30–45 minutes before you want to eat."] },
  { id: "during", title: "During the party", days: 0,
    tips: ["Greet people and point them to the food table.", "Keep an eye on ice and trash.", "Take a group photo before folks start leaving."] },
  { id: "cleanup", title: "Cleanup", days: 0,
    tips: ["Pack to-go plates so leftovers leave with guests.", "Return what you borrowed within a day or two.", "Send a thank-you text to the group."] },
];

const DAY = 86400000;
const shortDate = (d) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

const stepWhen = (step, event) => {
  if (step.when) return step.when;
  if (!event.date) return step.days ? `${step.days} days before` : "Party day";
  const party = new Date(event.date + "T12:00:00");
  if (step.days === 0) {
    if (step.setup && event.startTime && event.duration !== "allday") {
      const [h, m] = event.startTime.split(":").map(Number);
      const t = h * 60 + m - 120, hh = Math.floor(((t % 1440) + 1440) % 1440 / 60), mm = ((t % 60) + 60) % 60;
      return `Party day · start by ${hh % 12 || 12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
    }
    return `Party day · ${shortDate(party)}`;
  }
  const due = new Date(party.getTime() - step.days * DAY);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return due < today ? "Now" : `By ${shortDate(due)}`;
};

// Rules of thumb for a cookout, scaled to headcount.
const amounts = (adults, kids) => {
  const eaters = adults + kids * 0.5;
  const people = adults + kids;
  const r = (n) => Math.ceil(n);
  return [
    ["Meat (raw)", `${r(eaters * 0.5)} lbs`, "about ½ lb per adult"],
    ["Sides", `${Math.max(3, Math.min(6, r(people / 8)))} dishes`, "each one feeds about 10"],
    ["Buns or bread", `${r(eaters * 1.5)}`, "1–2 per person"],
    ["Drinks", `${r(people * 3)}`, "about 3 per person"],
    ["Ice", `${r(people * 1.5)} lbs`, "more if it's hot out"],
    ["Plates & cups", `${r(people * 2)} each`, "people grab seconds"],
  ];
};

export default function HostGuide({ event, peopleCount, guide = {}, onToggle, onClose, onOpenInvite }) {
  const done = guide.done || {};
  const [adults, setAdults] = useState(guide.adults ?? peopleCount);
  const [kids, setKids] = useState(guide.kids ?? 0);
  const [open, setOpen] = useState(() => (STEPS.find(s => !done[s.id] && s.id !== "basics") || STEPS[0]).id);

  const doneCount = STEPS.filter(s => done[s.id] || s.id === "basics").length;
  const pct = Math.round((doneCount / STEPS.length) * 100);
  const setCounts = (a, k) => { setAdults(a); setKids(k); onToggle({ adults: a, kids: k }); };

  return (
    <div role="dialog" aria-modal="true" aria-label="Host guide"
      style={{ position:"fixed", inset:0, background:T.bg, zIndex:300, overflowY:"auto", fontFamily:"var(--font-body)" }}>
      <div style={{ maxWidth:560, margin:"0 auto", padding:"24px 20px 60px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
          <div style={{ color:T.accent, fontSize:12, fontWeight:700, letterSpacing:"3px", textTransform:"uppercase" }}>Host Guide</div>
          <button onClick={onClose} style={{ ...S.ghostBtn, padding:"8px 16px", fontSize:14 }}>Done</button>
        </div>
        <h1 style={{ fontSize:"clamp(30px,8vw,44px)", fontWeight:900, color:T.text, margin:"0 0 6px", lineHeight:1.05 }}>
          How to host {event.name}
        </h1>
        <p style={{ color:T.textMid, margin:"0 0 18px", fontSize:15 }}>
          {[event.date && new Date(event.date + "T12:00:00").toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric" }), formatTime(event)].filter(Boolean).join(" · ")}
        </p>

        <div style={{ marginBottom:24 }}>
          <div style={{ display:"flex", justifyContent:"space-between", color:T.textMuted, fontSize:13, fontWeight:600, marginBottom:6 }}>
            <span>{doneCount} of {STEPS.length} steps</span><span>{pct}%</span>
          </div>
          <div style={{ height:6, background:T.surface2, borderRadius:3 }}>
            <div style={{ height:"100%", width:`${pct}%`, background:T.accent, borderRadius:3, transition:"width 0.4s" }} />
          </div>
        </div>

        <ol style={{ listStyle:"none", padding:0, margin:0, display:"flex", flexDirection:"column", gap:10 }}>
          {STEPS.map((step, i) => {
            const isDone = step.id === "basics" ? true : !!done[step.id];
            const isOpen = open === step.id;
            const when = stepWhen(step, event);
            return (
              <li key={step.id} style={{ border:`2px solid ${isOpen ? T.accent : T.border}`, borderRadius:14, background: isOpen ? T.surface : "transparent" }}>
                <button onClick={() => setOpen(isOpen ? null : step.id)} aria-expanded={isOpen}
                  style={{ width:"100%", display:"flex", alignItems:"center", gap:14, padding:"14px 16px", background:"none", border:"none", cursor:"pointer", textAlign:"left", fontFamily:"var(--font-body)" }}>
                  <span aria-hidden="true" style={{
                    width:34, height:34, borderRadius:"50%", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center",
                    fontWeight:800, fontSize:15, background: isDone ? T.green : "transparent", color: isDone ? "#fff" : T.text,
                    border: isDone ? "none" : `2px solid ${T.borderHover}`,
                  }}>{isDone ? "✓" : i + 1}</span>
                  <span style={{ flex:1 }}>
                    <span style={{ display:"block", color:T.text, fontSize:17, fontWeight:700, textDecoration: isDone && !isOpen ? "line-through" : "none", opacity: isDone && !isOpen ? 0.6 : 1 }}>{step.title}</span>
                    <span style={{ display:"block", color: when === "Now" ? T.accent : T.textMuted, fontSize:13, fontWeight:600, marginTop:2 }}>{when}</span>
                  </span>
                </button>
                {isOpen && (
                  <div style={{ padding:"0 16px 16px 64px" }}>
                    <ul style={{ margin:"0 0 14px", paddingLeft:18, color:T.textMid, fontSize:15, lineHeight:1.6 }}>
                      {step.tips.map(t => <li key={t}>{t}</li>)}
                    </ul>
                    {step.menu && (
                      <div style={{ background:T.bg, border:`1px solid ${T.border}`, borderRadius:10, padding:14, marginBottom:14 }}>
                        <div style={{ display:"flex", gap:10, marginBottom:12 }}>
                          {[["Adults", adults, v => setCounts(v, kids)], ["Kids", kids, v => setCounts(adults, v)]].map(([lbl, val, set]) => (
                            <label key={lbl} style={{ flex:1, color:T.textMuted, fontSize:12, fontWeight:700, letterSpacing:"1.5px", textTransform:"uppercase" }}>
                              {lbl}
                              <input type="number" min="0" inputMode="numeric" value={val}
                                onChange={e => set(Math.max(0, parseInt(e.target.value || "0", 10)))}
                                style={{ ...S.input, marginTop:6, padding:"10px 12px", fontSize:17 }} />
                            </label>
                          ))}
                        </div>
                        {amounts(adults, kids).map(([what, qty, note]) => (
                          <div key={what} style={{ display:"flex", justifyContent:"space-between", gap:10, padding:"8px 0", borderTop:`1px solid ${T.border}` }}>
                            <span style={{ color:T.text, fontSize:15 }}>{what}<span style={{ display:"block", color:T.textMuted, fontSize:12 }}>{note}</span></span>
                            <span style={{ color:T.text, fontSize:17, fontWeight:800, whiteSpace:"nowrap" }}>{qty}</span>
                          </div>
                        ))}
                        <p style={{ color:T.textMuted, fontSize:12, margin:"8px 0 0" }}>Rules of thumb. Big eaters? Round up.</p>
                      </div>
                    )}
                    {step.id === "invite" && (
                      <button onClick={onOpenInvite} style={{ ...S.btn, width:"100%", marginBottom:10 }}>Open Invite</button>
                    )}
                    {step.id !== "basics" && (
                      <button onClick={() => {
                        onToggle({ done: { ...done, [step.id]: !isDone } });
                        if (!isDone) { const next = STEPS.slice(i + 1).find(s => !done[s.id]); setOpen(next ? next.id : null); }
                      }}
                        style={isDone ? { ...S.ghostBtn, width:"100%" } : { ...S.btn, width:"100%", background:T.green }}>
                        {isDone ? "Mark as not done" : "Mark step done"}
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
