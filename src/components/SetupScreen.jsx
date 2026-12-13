import { useState } from 'react';
import { VIBES, LOCATIONS, HOLIDAYS, uid, holidayDate, DURATIONS, formatTime } from '../data';
import { S, T } from '../styles';

const ARROW = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='9' viewBox='0 0 14 9'><path d='M1 1l6 6 6-6' fill='none' stroke='%23F5E6D0' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>\")";

const selectStyle = {
  ...S.input,
  appearance: "none",
  WebkitAppearance: "none",
  paddingRight: 46,
  backgroundImage: ARROW,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 16px center",
  backgroundSize: "14px 9px",
  cursor: "pointer",
  colorScheme: "dark",
};

const optionStyle = { background: "#161616", color: "#F5E6D0" };
const optional = <span style={{ color: T.textMuted, fontWeight: 600 }}>(optional)</span>;

const HOST_CHOICES = [
  { id: "me", label: "Me", hint: "Just me hosting" },
  { id: "us", label: "Us", hint: "Hosting together" },
];

export default function SetupScreen({ onComplete, onBack }) {
  const [step, setStep] = useState(0);
  const [event, setEvent] = useState({ name: "", date: "", location: "", address: "", theme: "", holiday: "", startTime: "", duration: "" });
  const [locChoice, setLocChoice] = useState("");
  const [dateMode, setDateMode] = useState("holiday"); // "holiday" = use the holiday's date, "other" = pick your own
  const [hostMode, setHostMode] = useState("");
  const [guests, setGuests] = useState([]);
  const [newGuest, setNewGuest] = useState("");

  const buildHosts = () =>
    hostMode ? [{ id: uid(), name: hostMode === "me" ? "Me" : "Us", isHost: true }] : [];

  const holidayNamesIt = event.holiday && event.holiday !== "Other holiday";
  const eventTitle = event.name.trim() || (holidayNamesIt ? event.holiday : "");
  const hDate = holidayNamesIt ? holidayDate(event.holiday) : "";
  const prettyDate = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const pickHoliday = (value) => {
    const d = value && value !== "Other holiday" ? holidayDate(value) : "";
    setEvent(ev => ({ ...ev, holiday: value, date: d || (dateMode === "holiday" ? "" : ev.date) }));
    setDateMode(d ? "holiday" : "other");
  };

  const chooseDateMode = (mode) => {
    setDateMode(mode);
    setEvent(ev => ({ ...ev, date: mode === "holiday" ? hDate : "" }));
  };

  const addGuest = () => {
    if (!newGuest.trim()) return;
    setGuests(prev => [...prev, { id: uid(), name: newGuest.trim(), isHost: false }]);
    setNewGuest("");
  };
  const removeGuest = (id) => setGuests(prev => prev.filter(g => g.id !== id));

  const pickLocation = (value) => {
    setLocChoice(value);
    setEvent(ev => ({ ...ev, location: value === "__other" ? "" : value }));
  };

  const steps = [
    {
      title: "Name Your Cookout",
      valid: eventTitle.length > 0,
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div>
            <label htmlFor="event-name" style={S.label}>Event Name {holidayNamesIt ? optional : "*"}</label>
            <input id="event-name" style={S.input} placeholder={holidayNamesIt ? `Leave blank to use "${event.holiday}"` : "e.g. The Diamond Family Cookout"}
              autoFocus value={event.name}
              onChange={e => setEvent(ev => ({ ...ev, name: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && eventTitle && setStep(1)}
              aria-required={!holidayNamesIt} />
          </div>
          <div>
            <label htmlFor="event-theme" style={S.label}>Vibe / Theme {optional}</label>
            <select id="event-theme" style={selectStyle} value={event.theme}
              onChange={e => setEvent(ev => ({ ...ev, theme: e.target.value }))}>
              <option value="" style={optionStyle}>Choose a vibe</option>
              {VIBES.map(v => <option key={v} value={v} style={optionStyle}>{v}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="event-holiday" style={S.label}>Holiday {optional}</label>
            <select id="event-holiday" style={selectStyle} value={event.holiday}
              onChange={e => pickHoliday(e.target.value)}>
              <option value="" style={optionStyle}>Not a holiday</option>
              {HOLIDAYS.map(g => (
                <optgroup key={g.group} label={g.group} style={optionStyle}>
                  {g.items.map(h => <option key={h} value={h} style={optionStyle}>{h}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        </div>
      ),
    },
    {
      title: "When & Where",
      valid: event.date.length > 0,
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div>
            <label htmlFor="event-date" style={S.label}>Date *</label>
            {hDate && (
              <div role="group" aria-label="Date choice" style={{ display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
                {[["holiday", event.holiday], ["other", "Other date"]].map(([mode, label]) => {
                  const on = dateMode === mode;
                  return (
                    <button key={mode} type="button" aria-pressed={on} onClick={() => chooseDateMode(mode)}
                      style={{
                        background: on ? T.accent : "transparent", color: T.text,
                        border: `2px solid ${on ? T.accent : T.borderHover}`, borderRadius: 999,
                        padding: "10px 18px", fontFamily: "var(--font-body)", fontWeight: 700,
                        fontSize: 15, cursor: "pointer",
                      }}>{label}</button>
                  );
                })}
              </div>
            )}
            {hDate && dateMode === "holiday" ? (
              <div id="event-date" style={{ ...S.input, display: "flex", alignItems: "center" }} aria-live="polite">
                {prettyDate(hDate)}
              </div>
            ) : (
              <input id="event-date" type="date" style={{ ...S.input, colorScheme: "dark" }} value={event.date}
                onChange={e => setEvent(ev => ({ ...ev, date: e.target.value }))}
                aria-required="true" />
            )}
            {holidayNamesIt && !hDate && (
              <p style={{ color: T.textMuted, fontSize: 14, margin: "10px 0 0" }}>{event.holiday} doesn't have one set date. Pick the day you're celebrating.</p>
            )}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 14 }}>
            <div>
              <label htmlFor="event-start" style={S.label}>Start Time {optional}</label>
              {event.duration === "allday" ? (
                <div style={{ ...S.input, color: T.textMuted, display: "flex", alignItems: "center" }}>All day</div>
              ) : (
                <input id="event-start" type="time" style={{ ...S.input, colorScheme: "dark" }} value={event.startTime}
                  onChange={e => setEvent(ev => ({ ...ev, startTime: e.target.value }))} />
              )}
            </div>
            <div>
              <span id="duration-label" style={S.label}>How Long? {optional}</span>
              <div role="group" aria-labelledby="duration-label" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {DURATIONS.map(d => {
                  const on = event.duration === d.id;
                  return (
                    <button key={d.id} type="button" aria-pressed={on}
                      onClick={() => setEvent(ev => ({ ...ev, duration: on ? "" : d.id }))}
                      style={{
                        background: on ? T.accent : "transparent", color: T.text,
                        border: `2px solid ${on ? T.accent : T.borderHover}`, borderRadius: 999,
                        padding: "10px 16px", fontFamily: "var(--font-body)", fontWeight: 700,
                        fontSize: 15, cursor: "pointer",
                      }}>{d.label}</button>
                  );
                })}
              </div>
              {event.startTime && event.duration && event.duration !== "allday" && (
                <p style={{ color: T.textMid, fontSize: 15, fontWeight: 600, margin: "12px 0 0" }}>{formatTime(event)}</p>
              )}
            </div>
          </div>
          <div>
            <label htmlFor="event-location" style={S.label}>Location Name</label>
            <select id="event-location" style={selectStyle} value={locChoice}
              onChange={e => pickLocation(e.target.value)}>
              <option value="" style={optionStyle}>Choose a spot</option>
              {LOCATIONS.map(l => <option key={l} value={l} style={optionStyle}>{l}</option>)}
              <option value="__other" style={optionStyle}>Other (type your own)</option>
            </select>
            {locChoice === "__other" && (
              <input id="event-location-custom" aria-label="Location name" style={{ ...S.input, marginTop: 10 }}
                placeholder="Name the spot" autoFocus value={event.location}
                onChange={e => setEvent(ev => ({ ...ev, location: e.target.value }))} />
            )}
          </div>
          <div>
            <label htmlFor="event-address" style={S.label}>Address <span style={{ color: T.textMuted, fontWeight: 600 }}>(optional)</span></label>
            <input id="event-address" style={S.input} placeholder="123 Main St, Kansas City, MO"
              value={event.address} onChange={e => setEvent(ev => ({ ...ev, address: e.target.value }))} />
          </div>
        </div>
      ),
    },
    {
      title: "Party Host",
      valid: true,
      content: (
        <div>
          <span id="host-label" style={S.label}>Who's hosting?</span>
          <p style={{ color: T.textMuted, fontSize: 15, margin: "0 0 18px", lineHeight: 1.5 }}>
            Hosts appear at the top of every list and can cover entire categories with one tap.
          </p>
          <div role="group" aria-labelledby="host-label" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {HOST_CHOICES.map(c => {
              const on = hostMode === c.id;
              return (
                <button key={c.id} type="button" aria-pressed={on}
                  onClick={() => setHostMode(on ? "" : c.id)}
                  style={{
                    background: on ? T.accent : T.surface,
                    border: `2px solid ${on ? T.accent : T.borderHover}`,
                    borderRadius: 14, padding: "28px 12px", cursor: "pointer",
                    color: on ? "#F5E6D0" : T.text, fontFamily: "var(--font-body)",
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                  }}>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 38, lineHeight: 1 }}>{c.label}</span>
                  <span style={{ fontWeight: 500, fontSize: 14, color: on ? "#F5E6D0" : T.textMid }}>{c.hint}</span>
                </button>
              );
            })}
          </div>
          {!hostMode && (
            <p style={{ color: T.textMuted, fontSize: 14, fontFamily: "var(--font-body)", marginTop: 14 }}>Skip if not needed</p>
          )}
        </div>
      ),
    },
    {
      title: "Who's Coming?",
      valid: true,
      content: (
        <div>
          <label htmlFor="guest-name" style={S.label}>Add Family & Friends</label>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <input id="guest-name" aria-label="Guest name" style={{ ...S.input, flex: 1 }} placeholder="First name or nickname"
              value={newGuest} onChange={e => setNewGuest(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addGuest()} autoFocus />
            <button onClick={addGuest} style={S.btn}>Add</button>
          </div>
          {guests.length > 0 ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {guests.map(g => (
                <div key={g.id} style={{
                  background: T.accentDim, border: `1px solid ${T.accentBorder}`,
                  borderRadius: 20, padding: "7px 12px 7px 16px",
                  display: "flex", alignItems: "center", gap: 8, color: T.text, fontSize: 15,
                }}>
                  {g.name}
                  <span onClick={() => removeGuest(g.id)}
                    style={{ cursor: "pointer", color: T.accent, fontSize: 16, lineHeight: 1 }}>&times;</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: T.textMuted, fontSize: 14, fontStyle: "italic" }}>
              Add people to assign items - more can be added later
            </p>
          )}
        </div>
      ),
    },
  ];

  const current = steps[step];
  const invalidLabel = step === 0 ? "Name it or pick a holiday" : "Pick a date to continue";

  const finish = () => {
    const hosts = buildHosts();
    onComplete({ event: { ...event, name: eventTitle }, hosts, guests: [...hosts, ...guests] });
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start", padding: "clamp(32px,10vh,96px) 24px 24px" }}>
      <div style={{ width: "100%", maxWidth: 500 }}>
        <div role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={steps.length} aria-label={`Step ${step + 1} of ${steps.length}`} style={{ display: "flex", gap: 6, marginBottom: 48 }}>
          {steps.map((_, i) => (
            <div key={i} onClick={() => i < step && setStep(i)} role={i < step ? "button" : undefined} tabIndex={i < step ? 0 : undefined} aria-label={i < step ? `Go back to step ${i + 1}` : undefined} onKeyDown={e => { if (i < step && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setStep(i); }}} style={{
              flex: 1, height: 6, borderRadius: 3, cursor: i < step ? "pointer" : "default",
              background: i <= step ? T.accent : T.border, transition: "background 0.3s",
            }} />
          ))}
        </div>

        <p style={{ color: T.textMuted, fontSize: 12, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: 8, fontFamily: "var(--font-body)" }}>
          Step {step + 1} of {steps.length}
        </p>
        <h2 style={{ color: T.text, fontSize: 30, fontWeight: 600, margin: "0 0 36px" }}>
          {current.title}
        </h2>

        {current.content}

        <div style={{ display: "flex", gap: 10, marginTop: 44 }}>
          <button onClick={() => step === 0 ? onBack() : setStep(s => s - 1)} style={S.ghostBtn}>Back</button>
          <button
            onClick={() => step < steps.length - 1 ? setStep(s => s + 1) : finish()}
            disabled={!current.valid}
            style={{ ...S.btn, flex: 1, ...(current.valid ? {} : { background: T.surface2, color: T.textMuted, border: `1px dashed ${T.borderHover}` }), cursor: current.valid ? "pointer" : "not-allowed", fontSize: step === steps.length - 1 ? 16 : 14 }}>
            {step === steps.length - 1 ? "Let's Get It" : current.valid ? "Next" : invalidLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
