import { T } from '../styles';

const SECTIONS = [
  ["What we store", "The events you plan (name, date, time, place, guest first names, and who's bringing what), RSVPs guests send, and your email address if you choose to save your events."],
  ["Why", "To show your plan on any phone, let guests answer, and sign you in. That's it."],
  ["What we don't do", "We don't sell your information, show ads, or send marketing email. Your email is only used to send sign-in links."],
  ["Who can see what", "Anyone with an event's guest link can see the event details and the first names of people who replied. Only someone with the host link, or the signed-in host, can edit the event."],
  ["Where it's kept", "Event data is stored with Supabase, our database provider, in the United States."],
  ["Deleting your data", "Ask us to delete your account or an event and we'll remove it. Email the contact listed at rare-user.com."],
];

export default function PrivacyPage() {
  return (
    <div style={{ minHeight:"100vh", background:T.bg, fontFamily:"var(--font-body)" }}>
      <div style={{ maxWidth:640, margin:"0 auto", padding:"36px 24px 60px" }}>
        <a href="/" style={{ color:T.accent, fontSize:12, fontWeight:700, letterSpacing:"3px", textTransform:"uppercase", textDecoration:"none" }}>Get Together</a>
        <h1 style={{ fontSize:"clamp(34px,9vw,52px)", fontWeight:900, color:T.text, margin:"10px 0 8px", lineHeight:1 }}>Privacy</h1>
        <p style={{ color:T.textMuted, fontSize:14, margin:"0 0 28px" }}>Plain-language summary · Updated December 2026</p>
        {SECTIONS.map(([h, p]) => (
          <section key={h} style={{ borderTop:`1px solid ${T.border}`, padding:"18px 0" }}>
            <h2 style={{ color:T.text, fontSize:19, fontWeight:800, margin:"0 0 6px" }}>{h}</h2>
            <p style={{ color:T.textMid, fontSize:16, lineHeight:1.6, margin:0 }}>{p}</p>
          </section>
        ))}
        <p style={{ color:T.textMuted, fontSize:13, marginTop:24 }}>Get Together is made by RARE User LLC.</p>
      </div>
    </div>
  );
}
