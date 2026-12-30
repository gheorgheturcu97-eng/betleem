-- NEAPLICATĂ: se arată întâi proprietarului („Arată-mi migrarea și funcția înainte să le pui pe Supabase”).
-- 🚪 Codul bisericii (30 dec. 2026): fiecare biserică are UN cod fix. Cine îl scrie (un om pe telefon sau un calculator) NU
-- intră: ajunge pe o listă de așteptare, iar un coordonator al bisericii apasă „Acceptă” sau „Refuză”. Două tabele, la care
-- ajunge DOAR funcția „reverb-join” (cheia de serviciu):
--   church_codes    codul bisericii (6 semne). Ținut ca text, ca să-l poată vedea coordonatorul oricând; singur nu deschide nimic.
--   join_requests   cererile: numele scris de cel care cere, felul dispozitivului și AMPRENTA secretului făcut pe dispozitivul
--                   lui (secretul nu ajunge aici). Fără telefon, fără e-mail, fără adresă de internet.
-- Nimeni nu citește tabelele direct: RLS pornit, fără nicio regulă, iar drepturile pentru anon și authenticated sunt scoase.
begin;
create table public.church_codes (
  church_id  uuid primary key references public.churches(id) on delete cascade,   -- biserica ștearsă își ia codul cu ea
  code       text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  made_by    uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.church_codes enable row level security;
revoke all on public.church_codes from public, anon, authenticated;
grant select, insert, update, delete on public.church_codes to service_role;
comment on table public.church_codes is 'Codul fix al bisericii. Singur nu deschide nimic: fiecare cerere e acceptată de un coordonator. Doar funcția reverb-join.';

create table public.join_requests (
  id          uuid primary key default gen_random_uuid(),
  church_id   uuid not null references public.churches(id) on delete cascade,
  kind        text not null check (kind in ('person', 'hub')),                    -- un om (telefonul lui) sau un calculator
  name        text not null check (length(name) between 2 and 60),                -- scris de cel care cere; îl verifică coordonatorul
  device      text not null default '' check (length(device) <= 60),              -- „iPhone”, „Mac”…: doar felul, nimic care să-l identifice
  secret_hash text not null unique check (secret_hash ~ '^[0-9a-f]{64}$'),        -- amprenta secretului de pe dispozitiv
  state       text not null default 'waiting' check (state in ('waiting', 'accepted', 'refused')),
  invite_id   uuid references public.invites(id) on delete set null,              -- omul de la „Oameni” ca care a fost acceptat
  decided_by  uuid references auth.users(id) on delete set null,
  decided_at  timestamptz,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null                                                -- o cerere nerezolvată se stinge singură
);
create index join_requests_church_idx on public.join_requests (church_id, state);
alter table public.join_requests enable row level security;
revoke all on public.join_requests from public, anon, authenticated;
grant select, insert, update, delete on public.join_requests to service_role;
comment on table public.join_requests is 'Cererile de intrare cu codul bisericii, până le acceptă sau le refuză un coordonator. Doar funcția reverb-join.';
commit;
