-- CIORNĂ (22 dec. 2026), din pachetul „Reverb Mobil v3”. NU e aplicată. NU o rula fără acordul proprietarului.
-- „Urmărește live” pe telefon: calculatorul principal al bisericii scrie ce moment e pe ecran; telefoanele doar citesc.
-- Mai trebuie, tot cu acord: acțiunea „liveCursor” în funcția reverb-hub (doar calculatorul principal scrie) și, pe calculator,
-- trimiterea poziției (pornită cu REVERB_LIVE_CURSOR=1). Până atunci butonul e ascuns în apps/web/index.html (LIVE_CURSOR=false).
-- De verificat înainte: că private.has_role există cu această semnătură, RLS între două biserici, publicația realtime.
begin;
create table public.reverb_live_cursor (
  church_id uuid primary key references public.churches(id) on delete cascade,
  service_id text,
  item_id text,
  changed_at timestamptz not null default now()
);
alter table public.reverb_live_cursor enable row level security;
revoke all on public.reverb_live_cursor from public, anon, authenticated;
grant select on public.reverb_live_cursor to authenticated;
grant select,insert,update on public.reverb_live_cursor to service_role;
create policy read_cursor on public.reverb_live_cursor for select to authenticated
using (private.has_role(church_id,'member'));
alter publication supabase_realtime add table public.reverb_live_cursor;
commit;
