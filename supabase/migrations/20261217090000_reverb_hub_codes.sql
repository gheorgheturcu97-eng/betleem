-- 🔑 A short code that links one more computer to the church (8 characters, 30 minutes, used once), made by a computer that
-- is already linked. Kept only as a hash. No policy for people: only the function reverb-code (service role) touches these.
create table if not exists public.hub_codes (
  code_hash text primary key,
  church_id uuid not null references public.churches(id) on delete cascade,
  made_by uuid references public.hub_devices(id) on delete set null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.hub_codes enable row level security;
revoke all on public.hub_codes from anon, authenticated;
grant select, insert, update, delete on public.hub_codes to service_role;
-- wrong codes, counted so that guessing stops early (no address, nothing about who tried)
create table if not exists public.hub_code_fails (
  id bigint generated always as identity primary key,
  at timestamptz not null default now()
);
alter table public.hub_code_fails enable row level security;
revoke all on public.hub_code_fails from anon, authenticated;
grant select, insert, delete on public.hub_code_fails to service_role;
