-- NEAPLICATĂ: se arată întâi proprietarului („Arată-mi migrarea și funcția înainte să le pui pe Supabase”).
-- 💬 Feedback scurt după program (29 dec. 2026): fiecare om din echipă răspunde pe telefon la câteva întrebări sau sare peste
-- ele. O singură tabelă, la care ajunge DOAR funcția „reverb-pulse” (cheia de serviciu):
--   program_pulse  un rând de om și de program: răspunsurile curățate (puls-core.js) sau „a sărit”.
--                  FĂRĂ nume, FĂRĂ utilizator, FĂRĂ oră: doar un semn (amprenta omului pentru ACEL program, făcută de
--                  funcție), ca nimeni să nu răspundă de două ori și ca răspunsul să poată fi rescris. Același om are alt
--                  semn la alt program, deci rândurile nu pot fi legate între ele.
-- Nimeni nu citește tabela direct: RLS pornit, fără nicio regulă, iar drepturile pentru anon și authenticated sunt scoase.
-- Liderii primesc de la funcție doar răspunsurile ADUNATE (medii și texte fără nume), și doar de la 3 răspunsuri în sus.
begin;
create table public.program_pulse (
  church_id  uuid not null references public.churches(id) on delete cascade,   -- biserica ștearsă își ia răspunsurile cu ea
  service_id text not null check (length(service_id) between 1 and 80),        -- programul din plans.doc.services
  mark       text not null check (mark ~ '^[0-9a-f]{64}$'),                    -- semnul omului pentru acest program
  answers    jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 8000),
  skipped    boolean not null default false,
  day        date not null default current_date,                               -- doar ziua, pentru curățenie; nu ora
  primary key (church_id, service_id, mark)
);
alter table public.program_pulse enable row level security;
revoke all on public.program_pulse from public, anon, authenticated;
grant select, insert, update, delete on public.program_pulse to service_role;
comment on table public.program_pulse is 'Feedback scurt după program: un rând de om și de program, fără utilizator și fără oră. Doar funcția reverb-pulse.';
commit;
