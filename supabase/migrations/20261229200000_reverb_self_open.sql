-- 🏠 A church opens itself from its own computer (29 Dec 2026, supabase/functions/reverb-open).
-- 1) churches.self_opened: the owner sees in his list which churches opened themselves (and when: created_at).
-- 2) church_opens: one row per opening (when, and the fingerprint of where it came from, never the address itself),
--    only to count them: a few per connection a day, a few dozen a day in all. Rows older than three days are deleted
--    by the function. Nobody reads this table except the function (no rules for people, like hub_codes).
alter table public.churches add column if not exists self_opened boolean not null default false;
-- 3) invites.by_hub: a coordinator link made by the church's own computer (not by a person), so the computer can later
--    replace exactly that link (new or lost phone) and no other.
alter table public.invites add column if not exists by_hub boolean not null default false;

create table if not exists public.church_opens (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  source text check (source is null or length(source) = 64)
);
create index if not exists church_opens_at_idx on public.church_opens (at);
alter table public.church_opens enable row level security;
revoke all on public.church_opens from anon, authenticated;
grant select, insert, delete on public.church_opens to service_role;
