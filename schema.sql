-- Memory palace study schema for Supabase (Postgres).
-- Run in the SQL editor of your project. Use the anon key in the app, never service_role.

create table if not exists public.sessions (
  participant_code text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists sessions_updated_at_idx on public.sessions (updated_at desc);

alter table public.sessions enable row level security;

-- Open policies for an anonymous study client. Restrict these if you add researcher auth.
drop policy if exists "sessions_select_anon" on public.sessions;
drop policy if exists "sessions_insert_anon" on public.sessions;
drop policy if exists "sessions_update_anon" on public.sessions;

create policy "sessions_select_anon"
  on public.sessions for select
  to anon
  using (true);

create policy "sessions_insert_anon"
  on public.sessions for insert
  to anon
  with check (true);

create policy "sessions_update_anon"
  on public.sessions for update
  to anon
  using (true)
  with check (true);

-- Optional append-only event log (the JSON payload already contains events).
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  participant_code text not null references public.sessions (participant_code) on delete cascade,
  t timestamptz not null,
  type text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

drop policy if exists "events_select_anon" on public.events;
drop policy if exists "events_insert_anon" on public.events;

create policy "events_select_anon"
  on public.events for select
  to anon
  using (true);

create policy "events_insert_anon"
  on public.events for insert
  to anon
  with check (true);
