-- 🚪 Fix for the guard added a few minutes ago (20261229210000_reverb_church_close.sql): it called
-- private.is_reverb_admin() in the same condition for every role, and a role without the right to run that function
-- (the server functions' own role) was refused on ANY change of a church's row. Now the guard runs with its owner's
-- rights and asks "is he the administrator?" only for a signed-in person who really tries to change one of the two marks.
create or replace function private.church_marks_guard() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.self_opened is distinct from old.self_opened or new.closed_at is distinct from old.closed_at then
    if coalesce((select auth.role()), '') = 'authenticated' then
      if not private.is_reverb_admin() then
        new.self_opened := old.self_opened; new.closed_at := old.closed_at;
      end if;
    end if;
  end if;
  return new;
end $$;
revoke all on function private.church_marks_guard() from public, anon, authenticated;
