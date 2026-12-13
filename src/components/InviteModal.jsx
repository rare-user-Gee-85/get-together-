import { useState, useEffect, useRef } from 'react';
import { S, T } from '../styles';
import { buildRSVPLink, formatTime } from '../data';
import { guestLink, manageLink } from '../cloud';

export default function InviteModal({ event, guests, items, hosts, cloud, pdfDataURL, onClose }) {
  const [selectedGuest, setSelectedGuest] = useState("");
  const [listDownloaded, setListDownloaded] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [hostCopied, setHostCopied] = useState(false);
  const modalRef = useRef(null);

  // Escape key and focus trap
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll('button, input, select, a, [tabindex]:not([tabindex="-1"])');
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const formatDate = (d) => {
    if (!d) return "TBD";
    return new Date(d + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  };

  const buildMessage = (guestName, rsvpLink) => {
    let msg = `Hey${guestName ? " " + guestName : ""}!\n\n`;
    msg += `You're invited to ${event.name || "the cookout"}!\n`;
    if (event.theme) msg += `Vibe: ${event.theme}\n`;
    if (event.holiday) msg += `Holiday: ${event.holiday}\n`;
    msg += `Date: ${formatDate(event.date)}\n`;
    if (formatTime(event)) msg += `Time: ${formatTime(event)}\n`;
    if (event.location) msg += `Location: ${event.location}\n`;
    if (event.address) msg += `Address: ${event.address}\n`;
    msg += `\n`;

    const guestObj = guests.find(g => g.id === selectedGuest);
    const assigned = guestObj ? items.filter(i => i.assignedTo === guestObj.id) : [];
    if (assigned.length > 0) {
      msg += `Your assignment${assigned.length > 1 ? "s" : ""}:\n`;
      assigned.forEach(i => msg += `  - ${i.name}\n`);
      msg += `\n`;
    }

    if (rsvpLink) {
      msg += `RSVP here:\n${rsvpLink}\n\n`;
    }

    msg += `See you there!`;
    return msg;
  };

  const guest = guests.find(g => g.id === selectedGuest);
  const rsvpLink = cloud
    ? guestLink(cloud.code, guest?.id)
    : guest ? buildRSVPLink({ event, guests, items, hosts }, guest.id) : null;
  const hostLink = cloud ? manageLink(cloud.code, cloud.token) : null;
  const copyHostLink = () => {
    navigator.clipboard.writeText(hostLink).catch(() => {});
    setHostCopied(true);
    setTimeout(() => setHostCopied(false), 2000);
  };
  const message = buildMessage(guest?.name || "", rsvpLink);

  const copyMessage = () => navigator.clipboard.writeText(message).catch(() => {});

  const copyRSVPLink = () => {
    if (rsvpLink) {
      navigator.clipboard.writeText(rsvpLink).catch(() => {});
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  const openSMS = () => window.open(`sms:?body=${encodeURIComponent(message)}`);

  const downloadList = () => {
    if (!pdfDataURL) return;
    const base64 = pdfDataURL.split(",")[1];
    const html = decodeURIComponent(escape(atob(base64)));
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(event.name || "cookout").replace(/\s+/g, "-")}-list.html`;
    a.click();
    URL.revokeObjectURL(url);
    setListDownloaded(true);
  };

  const previewList = () => {
    if (!pdfDataURL) return;
    const base64 = pdfDataURL.split(",")[1];
    const html = decodeURIComponent(escape(atob(base64)));
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); }
  };

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:300, padding:16 }} onClick={onClose}>
      <div ref={modalRef} role="dialog" aria-modal="true" aria-label={`Invite to ${event.name}`} style={{ background:T.bg, border:"1px solid rgba(255,255,255,0.2)", borderRadius:16, width:"100%", maxWidth:540, maxHeight:"92vh", display:"flex", flexDirection:"column" }} onClick={e=>e.stopPropagation()}>

        <div style={{ padding:"22px 24px 16px", borderBottom:"1px solid rgba(255,255,255,0.12)", flexShrink:0 }}>
          <div style={{ fontFamily:"var(--font-body)", fontSize:12, letterSpacing:"1.5px", color:T.accent, marginBottom:6, textTransform:"uppercase" }}>Send Invites</div>
          <h3 style={{ fontWeight:600, fontSize:22, color:T.text, margin:0 }}>Invite to {event.name}</h3>
        </div>

        <div style={{ overflowY:"auto", flex:1, padding:"20px 24px", display:"flex", flexDirection:"column", gap:20 }}>

          {/* Guest picker */}
          <div>
            <label style={S.label}>Select a guest to personalize</label>
            <select value={selectedGuest} onChange={e => setSelectedGuest(e.target.value)} style={{ ...S.input, cursor:"pointer" }}>
              <option value="">{cloud ? "Everyone (group text)" : "Choose a guest..."}</option>
              {guests.map(g => (
                <option key={g.id} value={g.id}>{g.isHost ? `Host: ${g.name}` : g.name}</option>
              ))}
            </select>
          </div>

          {/* RSVP Link - shown when guest selected */}
          {rsvpLink && (
            <div style={{ background:"rgba(46,158,107,0.1)", border:"1px solid rgba(46,158,107,0.3)", borderRadius:10, padding:"16px" }}>
              <div style={{ fontFamily:"var(--font-body)", fontSize:12, letterSpacing:"1.2px", color:"#2E9E6B", marginBottom:8, textTransform:"uppercase" }}>
                {guest ? `Personal RSVP Link for ${guest.name}` : "Group RSVP Link"}
              </div>
              <p style={{ fontSize:14, color:T.textMid, marginBottom:12, lineHeight:1.6, fontStyle:"italic" }}>
                {guest
                  ? `When ${guest.name} taps this link, they'll see the event details, their assignments, and can answer in one tap.`
                  : "Drop this in the family group text. Everyone taps their name and answers. Replies show up on your dashboard."}
              </p>
              <div style={{ background:"rgba(255,255,255,0.07)", borderRadius:6, padding:"10px 12px", fontFamily:"var(--font-body)", fontSize:12, color:T.textMid, wordBreak:"break-all", marginBottom:10 }}>
                {rsvpLink.length > 80 ? rsvpLink.slice(0, 80) + "..." : rsvpLink}
              </div>
              <button onClick={copyRSVPLink} style={{ ...S.btn, width:"100%", padding:"10px", fontSize:13, background: linkCopied ? "#2E9E6B" : T.accent }}>
                {linkCopied ? "Link Copied!" : "Copy RSVP Link"}
              </button>
            </div>
          )}

          {/* Message preview */}
          <div>
            <label style={S.label}>Full Message Preview</label>
            <div style={{
              background:T.surface, border:"1px solid rgba(255,255,255,0.12)",
              borderRadius:8, padding:16, fontSize:14, color:T.textMid,
              whiteSpace:"pre-wrap", lineHeight:1.7, maxHeight:180, overflowY:"auto", fontFamily:"var(--font-body)",
            }}>
              {message}
            </div>
          </div>

          {hostLink && (
            <div style={{ border:`1px dashed ${T.borderHover}`, borderRadius:10, padding:16 }}>
              <div style={{ fontSize:12, letterSpacing:"1.2px", color:T.accent, marginBottom:6, textTransform:"uppercase", fontWeight:700 }}>Your host link (keep private)</div>
              <p style={{ fontSize:14, color:T.textMid, margin:"0 0 10px", lineHeight:1.5 }}>
                Opens this plan on any phone with full editing. Save it somewhere safe. Don't send it to guests.
              </p>
              <button onClick={copyHostLink} style={{ ...S.ghostBtn, width:"100%", padding:"10px", fontSize:14 }}>
                {hostCopied ? "Host Link Copied!" : "Copy My Host Link"}
              </button>
            </div>
          )}

          {/* Cookout list */}
          <div style={{ background:T.accentDim, border:`1px solid ${T.accentBorder}`, borderRadius:10, padding:"16px" }}>
            <div style={{ fontFamily:"var(--font-body)", fontSize:12, letterSpacing:"1.2px", color:T.accent, marginBottom:8, textTransform:"uppercase" }}>
              Cookout List + Day Of Checklist
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={previewList} style={{ ...S.ghostBtn, flex:1, padding:"10px", fontSize:13, color:T.textMid, textAlign:"center" }}>
                Preview
              </button>
              <button onClick={downloadList} style={{ ...S.btn, flex:2, padding:"10px", fontSize:13, background: listDownloaded ? "#2E9E6B" : T.accent }}>
                {listDownloaded ? "Downloaded!" : "Download List"}
              </button>
            </div>
            {listDownloaded && (
              <p style={{ fontSize:12, color:"#2E9E6B", fontFamily:"var(--font-body)", marginTop:8 }}>
                Saved to Downloads - share it in your group text.
              </p>
            )}
          </div>

          {/* Send buttons */}
          <div>
            <label style={S.label}>Send via</label>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              <button onClick={openSMS} style={{ ...S.btn, padding:"16px", fontSize:17, width:"100%" }}>
                Send via Text Message
              </button>
              <button onClick={copyMessage} style={{
                ...S.ghostBtn, padding:"12px 16px", fontSize:15, color:T.textMid, width:"100%",
              }}>
                Copy Message
              </button>
            </div>
          </div>

          {/* Rules link */}
          <div style={{ textAlign:"center", paddingTop:8 }}>
            <a href="/?page=rules" target="_blank" rel="noreferrer" style={{ color:T.textMuted, fontSize:13, fontFamily:"var(--font-body)", letterSpacing:"1px", textDecoration:"none" }}>
              Share the Cookout Rules
            </a>
          </div>
        </div>

        <div style={{ padding:"16px 24px", borderTop:"1px solid rgba(255,255,255,0.12)", flexShrink:0 }}>
          <button onClick={onClose} style={{ ...S.ghostBtn, width:"100%" }}>Close</button>
        </div>
      </div>
    </div>
  );
}
