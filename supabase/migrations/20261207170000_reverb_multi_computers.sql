-- 🔁 Pasul R: the same Reverb on several computers of one church (the Mac mini + the laptop at home).
-- hub_devices.main: the church computer (its address goes to the phones); the others only sync.
alter table public.hub_devices add column if not exists main boolean not null default false;
update public.hub_devices set main = true where revoked_at is null and main = false
  and id in (select distinct on (church_id) id from public.hub_devices where revoked_at is null order by church_id, created_at desc);

-- the church's look, shared by all its computers: backgrounds' folders, slide style, stage layouts, light scenes, macros
create table if not exists public.church_settings (
  church_id uuid primary key references public.churches(id) on delete cascade,
  doc jsonb not null default '{}'::jsonb,
  version integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.church_settings enable row level security;
revoke all on public.church_settings from anon, authenticated;
grant select, insert, update on public.church_settings to service_role;
