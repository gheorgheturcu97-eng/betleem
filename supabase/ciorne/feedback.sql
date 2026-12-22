-- CIORNĂ (22 dec. 2026). NU e aplicată. NU o rula fără acordul proprietarului.
-- 💬 Feedback după program, din Reverb online (telefonul de acasă). Pe calculatorul bisericii funcția există deja și își ține
-- răspunsurile în feedback.json; aici e perechea ei online. Regulile (teme, răspuns curat, rezultat de la 3 răspunsuri) sunt
-- aceleași: apps/local-hub/public/feedback-core.js, copiat în functions/_shared (un test ține copiile la fel).
--
-- Două tabele, la care NU ajunge niciun om direct (fără politici, ca la church_lead): doar funcția „reverb-feedback”
-- (ciorna e alături, feedback-functie.ts), care verifică cine e omul și ce are voie.
--   • reverb_feedback          = runda: pentru ce program, până când e deschisă, ce rânduri au devenit sarcini.
--   • reverb_feedback_answers  = răspunsurile. NU au user_id, NU au oră și NU au nume. „mark” e un semn al telefonului
--     (un număr la întâmplare ținut pe telefon, amestecat cu runda), ca omul să-și poată schimba răspunsul; din el nu se
--     poate afla cine e. Urmarea, spusă deschis: cineva cu două telefoane ar putea răspunde de două ori.
-- De verificat înainte de aplicare: test-feedback.sql (alături), RLS între două biserici, sfaturile Supabase (advisors).
begin;

create table public.reverb_feedback (
  id           uuid primary key default gen_random_uuid(),
  church_id    uuid not null references public.churches(id) on delete cascade,
  service_id   text not null check (length(service_id) between 1 and 80),      -- programul din plans.doc.services
  title        text not null check (length(title) between 1 and 120),
  service_date date,
  opened_at    timestamptz not null default now(),
  until        timestamptz not null,                                           -- se închide singură
  closed_at    timestamptz,                                                    -- „Închide acum”
  deleted_at   timestamptz,                                                    -- „Șterge” = în coș; nu se șterge pe loc
  tasks        jsonb not null default '[]'::jsonb check (jsonb_typeof(tasks) = 'array' and pg_column_size(tasks) < 60000),
  opened_by    uuid references auth.users(id) on delete set null               -- liderul care a cerut feedbackul (nu cine a răspuns)
);
create index reverb_feedback_church_idx on public.reverb_feedback (church_id, opened_at desc);

create table public.reverb_feedback_answers (
  round_id uuid not null references public.reverb_feedback(id) on delete cascade,
  mark     text not null check (mark ~ '^[A-Za-z0-9_-]{16,64}$'),
  answer   jsonb not null check (jsonb_typeof(answer) = 'object' and pg_column_size(answer) < 20000),
  primary key (round_id, mark)                                                 -- un telefon = un răspuns, care se poate rescrie
);

alter table public.reverb_feedback enable row level security;
alter table public.reverb_feedback_answers enable row level security;
revoke all on public.reverb_feedback, public.reverb_feedback_answers from public, anon, authenticated;
grant select, insert, update on public.reverb_feedback to service_role;
grant select, insert, update, delete on public.reverb_feedback_answers to service_role;
-- fără „create policy”, intenționat: cu RLS pornit și nicio politică, anon și authenticated nu văd și nu scriu nimic.

commit;
