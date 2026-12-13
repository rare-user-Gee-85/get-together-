import { useState, useEffect } from 'react';
import { T, S } from '../styles';
import { sendSignInEmail, verifyCode, listMyEvents, signOut } from '../cloud';

const formatDate = (d) => d
  ? new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })
  : "No date yet";

// Email in, then a link or 6-digit code. No password.
export function SignInBox({ title = "Save your events", subtitle, onClose }) {
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState("email"); // email | code
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const send = async () => {
    setBusy(true); setError("");
    const { error } = await sendSignInEmail(email.trim());
    setBusy(false);
    if (error) setError(error.status === 429 ? "Too many emails right now. Try again in a few minutes." : "That didn't send. Check the email and try again.");
    else setStage("code");
  };
  const verify = async () => {
    setBusy(true); setError("");
    const { error } = await verifyCode(email.trim(), code.trim());
    setBusy(false);
    if (error) setError("That code didn't work. Check it, or tap the link in the email instead.");
    else onClose && onClose(true);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={title}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.82)", zIndex:350, display:"flex", alignItems:"flex-end", justifyContent:"center", padding:16 }}>
      <div style={{ width:"100%", maxWidth:480, background:T.surface, border:`2px solid ${T.accent}`, borderRadius:20, padding:"24px 22px 20px", fontFamily:"var(--font-body)" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12, marginBottom:8 }}>
          <h2 style={{ color:T.text, fontSize:24, fontWeight:800, margin:0 }}>{stage === "email" ? title : "Check your email"}</h2>
          <button onClick={() => onClose && onClose(false)} aria-label="Close" style={{ background:"none", border:"none", color:T.textMuted, fontSize:26, lineHeight:1, cursor:"pointer", padding:0 }}>&times;</button>
        </div>
        {stage === "email" ? (
          <>
            <p style={{ color:T.textMid, fontSize:15, lineHeight:1.5, margin:"0 0 16px" }}>
              {subtitle || "Open your events on any phone. No password, just a link in your email."}
            </p>
            <label htmlFor="signin-email" style={S.label}>Email</label>
            <input id="signin-email" type="email" inputMode="email" autoComplete="email" style={S.input}
              placeholder="you@example.com" value={email}
              onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && validEmail && send()} />
            <button disabled={!validEmail || busy} onClick={send}
              style={{ ...S.btn, width:"100%", marginTop:12, padding:"16px", fontSize:17, opacity: validEmail ? 1 : 0.5 }}>
              {busy ? "Sending..." : "Email me a link"}
            </button>
            <p style={{ color:T.textMuted, fontSize:12, margin:"12px 0 0", textAlign:"center" }}>
              We only use your email to sign you in. <a href="/?page=privacy" style={{ color:T.textMid }}>Privacy</a>
            </p>
          </>
        ) : (
          <>
            <p style={{ color:T.textMid, fontSize:15, lineHeight:1.5, margin:"0 0 16px" }}>
              We sent a link to <strong style={{ color:T.text }}>{email.trim()}</strong>. Tap it to sign in. If the email has a 6-digit code, you can type it here instead.
            </p>
            <label htmlFor="signin-code" style={S.label}>Code (optional)</label>
            <input id="signin-code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} style={{ ...S.input, letterSpacing:"6px", fontSize:22 }}
              value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} onKeyDown={e => e.key === "Enter" && code.length >= 6 && verify()} />
            <button disabled={code.length < 6 || busy} onClick={verify}
              style={{ ...S.btn, width:"100%", marginTop:12, padding:"14px", opacity: code.length >= 6 ? 1 : 0.5 }}>
              {busy ? "Checking..." : "Sign in with code"}
            </button>
            <button onClick={() => { setStage("email"); setCode(""); }} style={{ background:"none", border:"none", color:T.textMuted, fontSize:14, marginTop:12, width:"100%", cursor:"pointer", textDecoration:"underline", fontFamily:"var(--font-body)" }}>
              Use a different email
            </button>
          </>
        )}
        {error && <p role="alert" style={{ color:T.accent, fontSize:14, margin:"10px 0 0" }}>{error}</p>}
      </div>
    </div>
  );
}

// List of a signed-in host's events.
export function MyEvents({ user, currentCode, onOpen, onNew, onBack, onSignedOut }) {
  const [events, setEvents] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { listMyEvents().then(setEvents).catch(() => setFailed(true)); }, []);

  return (
    <div style={{ minHeight:"100vh", background:T.bg, fontFamily:"var(--font-body)" }}>
      <div style={{ maxWidth:560, margin:"0 auto", padding:"28px 20px 60px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
          <button onClick={onBack} style={{ ...S.ghostBtn, padding:"8px 16px", fontSize:14 }}>Back</button>
          <button onClick={async () => { await signOut(); onSignedOut(); }} style={{ background:"none", border:"none", color:T.textMuted, fontSize:14, cursor:"pointer", textDecoration:"underline", fontFamily:"var(--font-body)" }}>Sign out</button>
        </div>
        <div style={{ color:T.accent, fontSize:12, fontWeight:700, letterSpacing:"3px", textTransform:"uppercase", marginBottom:8 }}>{user?.email}</div>
        <h1 style={{ fontSize:"clamp(34px,9vw,52px)", fontWeight:900, color:T.text, margin:"0 0 22px", lineHeight:1 }}>My Events</h1>
        <button onClick={onNew} style={{ ...S.btn, width:"100%", padding:"16px", fontSize:17, marginBottom:22 }}>+ Plan a new event</button>
        {failed && <p style={{ color:T.accent }}>Couldn't load your events. Check your signal and try again.</p>}
        {!events && !failed && <p style={{ color:T.textMuted, letterSpacing:"1.5px", fontSize:13 }}>LOADING...</p>}
        {events && events.length === 0 && <p style={{ color:T.textMuted }}>No saved events yet. Plan one and it'll show up here.</p>}
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {(events || []).map(e => (
            <button key={e.code} onClick={() => onOpen(e.code, e.token)}
              style={{ textAlign:"left", background: e.code === currentCode ? T.surface : "transparent", border:`2px solid ${e.code === currentCode ? T.accent : T.border}`, borderRadius:14, padding:"16px 18px", cursor:"pointer", fontFamily:"var(--font-body)" }}>
              <div style={{ color:T.text, fontSize:19, fontWeight:800 }}>{e.event?.name || "Untitled event"}</div>
              <div style={{ color:T.textMuted, fontSize:14, marginTop:4 }}>
                {formatDate(e.event?.date)} · {e.guests} {e.guests === 1 ? "guest" : "guests"}{e.code === currentCode ? " · open now" : ""}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
