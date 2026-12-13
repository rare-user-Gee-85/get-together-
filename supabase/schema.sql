-- GetTogether database setup
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- Guests and hosts never need an account. Hosts get a private manage link,
-- guests get a short join link. Tables are locked; the app only talks to the
-- functions at the bottom, which check the links.

create extension if not exists pgcrypto with schema extensions;

-- Crews: the ongoing group (family, team, church group). Events belong to a crew.
create table if not exists public.crews (
  id          uuid primary key default gen_random_uuid(),
  name        text not null default '',
  owner_hash  text not null,
  created_at  timestamptz not null default now()
);

create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  crew_id      uuid references public.crews(id) on delete set null,
  code         text not null unique,          -- short code in the guest link
  manage_hash  text not null,                 -- hash of the host's private token
  data         jsonb not null default '{}',   -- event, hosts, guests, items, plan
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.rsvps (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events(id) on delete cascade,
  guest_id    text not null,
  name        text not null,
  status      text not null check (status in ('going','maybe','no')),
  note        text not null default '',
  updated_at  timestamptz not null default now(),
  unique (event_id, guest_id)
);

alter table public.crews  enable row level security;
alter table public.events enable row level security;
alter table public.rsvps  enable row level security;
-- No policies on purpose: nobody reads or writes the tables directly.

create or replace function public._hash(t text) returns text
language sql immutable as $$ select encode(extensions.digest(t, 'sha256'), 'hex') $$;

create or replace function public._code(n int) returns text
language plpgsql volatile as $$
declare
  chars text := 'abcdefghjkmnpqrstuvwxyz23456789';
  out   text := '';
  b     bytea := extensions.gen_random_bytes(n);
begin
  for i in 0..n-1 loop
    out := out || substr(chars, (get_byte(b, i) % length(chars)) + 1, 1);
  end loop;
  return out;
end $$;

-- Host creates an event. Returns the guest code and the private manage token.
create or replace function public.create_event(p_data jsonb)
returns table (code text, manage_token text)
language plpgsql security definer set search_path = public as $$
declare
  v_code  text;
  v_token text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if octet_length(p_data::text) > 200000 then raise exception 'event too large'; end if;
  loop
    v_code := public._code(6);
    exit when not exists (select 1 from public.events e where e.code = v_code);
  end loop;
  insert into public.events (code, manage_hash, data) values (v_code, public._hash(v_token), p_data);
  return query select v_code, v_token;
end $$;

-- Host loads the full event plus every RSVP.
create or replace function public.get_event_manage(p_code text, p_token text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'data', e.data,
    'rsvps', coalesce((select jsonb_agg(jsonb_build_object(
        'guestId', r.guest_id, 'name', r.name, 'status', r.status,
        'note', r.note, 'updatedAt', r.updated_at) order by r.updated_at)
      from public.rsvps r where r.event_id = e.id), '[]'::jsonb))
  from public.events e
  where e.code = p_code and e.manage_hash = public._hash(p_token)
$$;

-- Host saves changes.
create or replace function public.update_event(p_code text, p_token text, p_data jsonb)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if octet_length(p_data::text) > 200000 then raise exception 'event too large'; end if;
  update public.events set data = p_data, updated_at = now()
   where code = p_code and manage_hash = public._hash(p_token);
  return found;
end $$;

-- Guest opens the join link: event details and who's coming (names and status only).
create or replace function public.get_event_public(p_code text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'data', e.data,
    'rsvps', coalesce((select jsonb_agg(jsonb_build_object(
        'guestId', r.guest_id, 'name', r.name, 'status', r.status))
      from public.rsvps r where r.event_id = e.id), '[]'::jsonb))
  from public.events e where e.code = p_code
$$;

-- Guest answers. Answering again updates the same RSVP.
create or replace function public.upsert_rsvp(p_code text, p_guest_id text, p_name text, p_status text, p_note text default '')
returns boolean
language plpgsql security definer set search_path = public as $$
declare v_event uuid;
begin
  select id into v_event from public.events where code = p_code;
  if v_event is null then return false; end if;
  insert into public.rsvps (event_id, guest_id, name, status, note)
  values (v_event, left(p_guest_id, 64), left(p_name, 80), p_status, left(coalesce(p_note, ''), 500))
  on conflict (event_id, guest_id)
  do update set name = excluded.name, status = excluded.status, note = excluded.note, updated_at = now();
  return true;
end $$;

revoke all on function public.create_event(jsonb), public.get_event_manage(text, text),
  public.update_event(text, text, jsonb), public.get_event_public(text),
  public.upsert_rsvp(text, text, text, text, text) from public;
grant execute on function public.create_event(jsonb), public.get_event_manage(text, text),
  public.update_event(text, text, jsonb), public.get_event_public(text),
  public.upsert_rsvp(text, text, text, text, text) to anon, authenticated;

-- ---- Host accounts (added Dec 13, 2026) ----
-- Signed-in hosts keep a list of their events so they can open them on any phone.
create table if not exists public.host_events (
  user_id    uuid not null references auth.users(id) on delete cascade,
  code       text not null references public.events(code) on delete cascade,
  token      text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, code)
);
alter table public.host_events enable row level security;
-- Functions save_my_event(code, token), list_my_events(), forget_my_event(code)
-- run as the signed-in user (auth.uid()); see migration "host_accounts" in Supabase.
