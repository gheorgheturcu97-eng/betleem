-- ✦ Planificare cu AI de pe telefon, prin Ollama de pe Mac mini: telefonul lasă cererea aici, calculatorul bisericii
-- (reverb-hub, cu cheia lui) o preia, o face cu AI-ul local și pune aici lista de schimbări. Nimic nu se salvează în
-- program până nu apasă omul ✓ pe telefon. Doar liderii pun și văd cererile lor; cererile vechi se șterg după 2 zile.
create table if not exists public.ai_jobs (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  service_id text not null default '',
  text text not null check (char_length(text) between 1 and 4000),
  status text not null default 'new' check (status in ('new', 'working', 'done', 'error')),
  result jsonb,
  created_at timestamptz not null default now(),
  picked_at timestamptz
);
create index if not exists ai_jobs_church_new on public.ai_jobs (church_id, created_at) where status = 'new';
alter table public.ai_jobs enable row level security;
create policy ai_jobs_insert on public.ai_jobs for insert to authenticated
  with check (user_id = (select auth.uid()) and private.has_role(church_id, 'leader'));
create policy ai_jobs_read on public.ai_jobs for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.ai_jobs from anon, authenticated;
grant select, insert on public.ai_jobs to authenticated;
