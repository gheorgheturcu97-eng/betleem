-- 🎚 R4: MD&TRACK pe cântare (marcaje, slide-uri pe cronologie, tempo, setările track-urilor), același pe toate
-- calculatoarele unei biserici. Un document pe biserică, scris doar de funcția reverb-hub (cheia calculatorului).
-- Fișierele audio nu sunt aici: doar numele lor.
create table if not exists public.church_tracks (
  church_id uuid primary key references public.churches(id) on delete cascade,
  doc jsonb not null default '{}'::jsonb,
  version integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.church_tracks enable row level security;
revoke all on public.church_tracks from anon, authenticated;
grant select, insert, update on public.church_tracks to service_role;
