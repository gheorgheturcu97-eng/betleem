-- APLICATĂ pe 22 dec. 2026 (migrarea „reverb_feedback”), cu acordul proprietarului („Da, pune-l”). De aici înainte nu se mai schimbă: o schimbare = o migrare nouă.
-- 💬 Feedback după program, pe internet. Două tabele, la care ajunge DOAR funcția „reverb-feedback” (cheia de serviciu):
--   reverb_feedback          o rundă: pentru ce program, până când stă deschisă, cheia din link
--   reverb_feedback_answers  răspunsurile, FĂRĂ nume, FĂRĂ utilizator, FĂRĂ oră: doar un semn al telefonului (ca omul să-și
--                            poată schimba răspunsul) și răspunsul curățat de feedback-core.js
-- Nimeni nu citește tabelele direct: RLS pornit, fără nicio regulă, iar drepturile pentru anon și authenticated sunt scoase.
begin;
create table public.reverb_feedback (
  id           uuid primary key default gen_random_uuid(),
  church_id    uuid not null references public.churches(id) on delete cascade,
  key          text not null check (key ~ '^[A-Za-z0-9_-]{16,64}$'),           -- cheia din link: cine o are poate răspunde
  form         text not null default 'complet' check (form in ('complet', 'scurt')),   -- 'scurt' = cel din aplicația de pe telefon, mai târziu
  service_id   text not null check (length(service_id) between 1 and 80),      -- programul din plans.doc.services, sau 'liber-…'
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
  answer   jsonb not null check (jsonb_typeof(answer) = 'object' and pg_column_size(answer) < 60000),
  primary key (round_id, mark)                                                 -- un telefon = un răspuns, care se poate rescrie
);
alter table public.reverb_feedback enable row level security;
alter table public.reverb_feedback_answers enable row level security;
revoke all on public.reverb_feedback, public.reverb_feedback_answers from public, anon, authenticated;
grant select, insert, update on public.reverb_feedback to service_role;
grant select, insert, update on public.reverb_feedback_answers to service_role;
commit;
