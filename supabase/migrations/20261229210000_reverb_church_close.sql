-- 🚪 The Reverb administrator can close a church and open it again (29 Dec 2026, supabase/functions/reverb-open: close / reopen).
-- Closing deletes no data of the church. It stops its computers and links and takes its people off the access list;
-- what was stopped is written in church_closed, so reopening puts everything back exactly as it was.
-- 1) churches.closed_at: when it was closed (empty = open). Shown in the administrator's list.
alter table public.churches add column if not exists closed_at timestamptz;

-- 2) church_closed: the "box" of one closed church: which computers and links were stopped, and the people's access rows.
--    Nobody reads it except the function (no rules for people, like hub_codes).
create table if not exists public.church_closed (
  church_id uuid primary key references public.churches(id) on delete cascade,
  closed_at timestamptz not null,
  closed_by uuid,
  devices   jsonb not null default '[]',
  invites   jsonb not null default '[]',
  members   jsonb not null default '[]'
);
alter table public.church_closed enable row level security;
revoke all on public.church_closed from anon, authenticated;
grant select, insert, update, delete on public.church_closed to service_role;

-- 3) A coordinator may change his church's name, city and logo (churches_coord_update), but not the two marks the
--    administrator relies on: "opened by itself" and "closed". For a signed-in person who is not the administrator they
--    stay as they were, whatever he sends.
create or replace function private.church_marks_guard() returns trigger language plpgsql set search_path to '' as $$
begin
  if (new.self_opened is distinct from old.self_opened or new.closed_at is distinct from old.closed_at)
     and coalesce((select auth.role()), '') = 'authenticated' and not private.is_reverb_admin() then
    new.self_opened := old.self_opened; new.closed_at := old.closed_at;
  end if;
  return new;
end $$;
drop trigger if exists churches_marks_guard on public.churches;
create trigger churches_marks_guard before update on public.churches for each row execute function private.church_marks_guard();
