-- 📝 9 Dec 2026: what a volunteer could not do in Reverb (told to the assistant), so the app's developer sees it.
create table if not exists public.reverb_requests (
  id uuid primary key default gen_random_uuid(),
  church_id uuid references public.churches(id) on delete cascade,
  text text not null,
  place text,
  kind text not null default 'lipsa',
  status text not null default 'nou',
  created_at timestamptz not null default now()
);
alter table public.reverb_requests enable row level security;
revoke all on public.reverb_requests from anon, authenticated;
grant select, insert, update on public.reverb_requests to service_role;
