-- 🧭 What the coordinators plan with (the year plan and the vision, goals, tasks, meetings, SWOT, the guests and their invitations),
-- one document per church, shared between the coordinators' computers. No policy for people on purpose: only the function
-- reverb-hub (service role), called with a computer's key that a coordinator made, reads or writes it.
create table if not exists public.church_lead (
  church_id uuid primary key references public.churches(id) on delete cascade,
  doc jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.church_lead enable row level security;
revoke all on public.church_lead from anon, authenticated;
grant select, insert, update on public.church_lead to service_role;
