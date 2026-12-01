-- 📚 The network's library: Betleem is the mother library (only Betleem writes it). Every other church of the network
-- has its own library, started from a copy of the mother one. What a church changes stays with it:
--   * „copiază la mine când editez”: editing a mother song from another church makes that church's own copy
--     (songs.source_id = the mother song), the mother song is never touched;
--   * „noi în Betleem”: mother songs added after the church took its copy, and that it has neither taken nor
--     refused yet; it takes them with one click (reverb_song_take) or says „nu” (song_skips).
-- A copy keeps the mother's local_id, so the program (which names songs by that id) finds it on that church's computer.

alter table public.songs add column if not exists source_id uuid references public.songs(id) on delete set null;
create unique index if not exists songs_church_source_idx on public.songs (church_id, source_id) where source_id is not null;
create index if not exists songs_source_idx on public.songs (source_id) where source_id is not null;

-- the library church of church c's network (null for the library church itself, or a church without a network)
create or replace function private.mother_of(c uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select n.library_church from public.churches ch join public.networks n on n.id = ch.network_id
  where ch.id = c and n.library_church is distinct from c $$;
revoke all on function private.mother_of(uuid) from public, anon;
grant execute on function private.mother_of(uuid) to authenticated;

-- a copy may only point at a song of its own network's mother library (no copying another church's private songs)
create or replace function private.check_song_source() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.source_id is not null and (tg_op = 'INSERT' or new.source_id is distinct from old.source_id) then
    if not exists (select 1 from public.songs s where s.id = new.source_id and s.church_id = private.mother_of(new.church_id)) then
      raise exception 'Cântarea sursă nu e din biblioteca rețelei' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists songs_check_source on public.songs;
create trigger songs_check_source before insert or update on public.songs for each row execute function private.check_song_source();

-- the mother songs a church said „nu” to (so they leave the „noi în Betleem” list)
create table if not exists public.song_skips (
  church_id uuid not null references public.churches(id) on delete cascade,
  song_id   uuid not null references public.songs(id) on delete cascade,
  at        timestamptz not null default now(),
  primary key (church_id, song_id)
);
alter table public.song_skips enable row level security;
create policy song_skips_read on public.song_skips for select to authenticated using (private.has_role(church_id, 'member'));
create policy song_skips_write on public.song_skips for insert to authenticated with check (private.can_edit_songs(church_id));
create policy song_skips_delete on public.song_skips for delete to authenticated using (private.can_edit_songs(church_id));
revoke all on public.song_skips from anon, authenticated;
grant select, insert, delete on public.song_skips to authenticated;

-- 📥 take mother songs into church c (one, several, or all of them when ids is null). Skips what c already has.
-- Returns how many were copied. Only the people who may write c's songs.
create or replace function public.reverb_song_take(c uuid, ids uuid[] default null) returns int
language plpgsql security definer set search_path = '' as $$
declare mother uuid := private.mother_of(c); n int;
begin
  if not private.can_edit_songs(c) then raise exception 'Doar liderii și echipa de închinare' using errcode = '42501'; end if;
  if mother is null then raise exception 'Biserica nu are o bibliotecă-mamă' using errcode = '22023'; end if;
  insert into public.songs (church_id, local_id, title, author, key, bpm, body, arrangement, tags, ccli, source_id, updated_by)
  select c, s.local_id, s.title, s.author, s.key, s.bpm, s.body, s.arrangement, s.tags, s.ccli, s.id, (select auth.uid())
  from public.songs s
  where s.church_id = mother and (ids is null or s.id = any(ids))
    and not exists (select 1 from public.songs o where o.church_id = c and (o.source_id = s.id or (s.local_id is not null and o.local_id = s.local_id)))
  limit 5000;
  get diagnostics n = row_count;
  if ids is not null then delete from public.song_skips k where k.church_id = c and k.song_id = any(ids); end if;
  return n;
end $$;
revoke all on function public.reverb_song_take(uuid, uuid[]) from public, anon;
grant execute on function public.reverb_song_take(uuid, uuid[]) to authenticated;

-- ✨ „noi în Betleem” for church c: mother songs made after c took its first copy, not taken and not refused.
-- Before the first copy the list is empty (the page offers „Pornește din biblioteca Betleem” instead).
create or replace function public.reverb_library_new(c uuid) returns table (id uuid, title text, author text, key text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.title, s.author, s.key, s.created_at from public.songs s
  where private.has_role(c, 'member')
    and s.church_id = private.mother_of(c)
    and s.created_at > (select min(o.created_at) from public.songs o where o.church_id = c and o.source_id is not null)
    and not exists (select 1 from public.songs o where o.church_id = c and (o.source_id = s.id or (s.local_id is not null and o.local_id = s.local_id)))
    and not exists (select 1 from public.song_skips k where k.church_id = c and k.song_id = s.id)
  order by s.created_at desc limit 200 $$;
revoke all on function public.reverb_library_new(uuid) from public, anon;
grant execute on function public.reverb_library_new(uuid) to authenticated;
