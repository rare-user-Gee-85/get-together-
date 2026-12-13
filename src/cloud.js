// Talks to the GetTogether Supabase project through its locked-down functions.
// The publishable key is meant to live in the app; the database only allows
// the functions in supabase/schema.sql, which check the host and guest links.
import { createClient } from '@supabase/supabase-js';

const URL_ = import.meta.env.VITE_SUPABASE_URL || "https://jgmkntjdvdwdlhyutzhe.supabase.co";
const KEY = import.meta.env.VITE_SUPABASE_KEY || "sb_publishable_s6iuwO3U5Ylyws-D4eEO3w_q7bd49gU";

// Used only for host sign-in. Implicit flow so the email link works even when
// the phone opens it in a different browser than the one that asked for it.
export const supabase = createClient(URL_, KEY, {
  auth: { flowType: "implicit", persistSession: true, detectSessionInUrl: true },
});

async function rpc(fn, args) {
  const { data } = await supabase.auth.getSession();
  const headers = { apikey: KEY, "Content-Type": "application/json" };
  if (data?.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`;
  const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers,
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${fn} failed (${res.status})`);
  return res.json();
}

export const createEvent = async (data) => {
  const rows = await rpc("create_event", { p_data: data });
  const row = Array.isArray(rows) ? rows[0] : rows;
  return { code: row.code, token: row.manage_token };
};
export const updateEvent = (code, token, data) => rpc("update_event", { p_code: code, p_token: token, p_data: data });
export const getEventManage = (code, token) => rpc("get_event_manage", { p_code: code, p_token: token });
export const getEventPublic = (code) => rpc("get_event_public", { p_code: code });
export const sendRSVP = (code, guestId, name, status, note = "") =>
  rpc("upsert_rsvp", { p_code: code, p_guest_id: guestId, p_name: name, p_status: status, p_note: note });

const origin = () => window.location.origin;
export const guestLink = (code, guestId) => `${origin()}/?e=${code}${guestId ? `&g=${guestId}` : ""}`;
export const manageLink = (code, token) => `${origin()}/?manage=${code}.${token}`;

// ---- Host accounts (optional, email only, no password) ----
export const sendSignInEmail = (email) =>
  supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin, shouldCreateUser: true },
  });
export const verifyCode = (email, token) => supabase.auth.verifyOtp({ email, token, type: "email" });
export const signOut = () => supabase.auth.signOut();
export const saveMyEvent = (code, token) => rpc("save_my_event", { p_code: code, p_token: token });
export const listMyEvents = () => rpc("list_my_events", {});
export const forgetMyEvent = (code) => rpc("forget_my_event", { p_code: code });
