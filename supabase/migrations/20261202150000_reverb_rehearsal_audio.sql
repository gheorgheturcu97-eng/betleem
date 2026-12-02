-- 🎧 Repetițiile mele, etapa 2: the rehearsal audio of a song (Guide, Instrumental, Full mix, single tracks).
-- The church computer (MD&TRACK) compresses its WAV tracks to AAC and puts them in the PRIVATE bucket "repetitii" under
-- <church>/<song local_id>/<sha256>.m4a, through the reverb-hub function (its own key; no person uploads directly).
-- A phone gets a signed link (short-lived) only if private.can_hear says so: a leader or coordinator of the church, or
-- someone placed (and not declined) on a service from 2 days ago to 45 days ahead that has the song.
-- Purely additive: no existing table, row or policy is changed. Audio is copyrighted and never goes in the repo.

-- 🎼 the time signature of a song ("4/4", "6/8"); optional
alter table public.songs add column if not exists meter text
  check (meter is null or meter ~ '^[0-9]{1,2}/[0-9]{1,2}$');

create table if not exists public.song_audio (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  song_local_id text not null check (length(song_local_id) between 1 and 80),
  kind text not null check (kind in ('guide', 'instrumental', 'full', 'track')),
  name text not null check (length(name) between 1 and 120),
  path text not null unique,
  bytes bigint not null check (bytes > 0 and bytes <= 52428800),
  seconds real check (seconds is null or seconds >= 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  mime text not null default 'audio/mp4',
  updated_at timestamptz not null default now(),
  unique (church_id, song_local_id, kind, name),
  unique (church_id, song_local_id, sha256)
);
create index if not exists song_audio_song on public.song_audio (church_id, song_local_id);
alter table public.song_audio enable row level security;

-- may the signed-in person listen to this song's rehearsal audio?
create or replace function private.can_hear(c uuid, song text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role(c, 'leader') or exists (
    select 1
      from public.plans p, jsonb_array_elements(coalesce(p.doc->'services', '[]')) s(v)
     where p.church_id = c
       and left(s.v->>'date', 10) between to_char(now() - interval '2 days', 'YYYY-MM-DD') and to_char(now() + interval '45 days', 'YYYY-MM-DD')
       and exists (select 1 from jsonb_array_elements(coalesce(s.v->'items', '[]')) i(x) where i.x->>'kind' = 'song' and i.x->>'songId' = song)
       and exists (select 1 from jsonb_each(coalesce(s.v->'assignments', '{}')) a(k, y)
                    where a.y->>'volunteer' = public.reverb_me(c) and coalesce(a.y->>'status', '') not in ('declined', 'leave')))
$$;
revoke all on function private.can_hear(uuid, text) from public, anon;
grant execute on function private.can_hear(uuid, text) to authenticated;

-- the same check from a storage path "<church>/<song>/<file>"; anything that is not such a path is refused
create or replace function private.can_hear_path(name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]{1,80}/[0-9a-f]{64}\.m4a$'
    then private.can_hear(split_part(name, '/', 1)::uuid, split_part(name, '/', 2)) else false end
$$;
revoke all on function private.can_hear_path(text) from public, anon;
grant execute on function private.can_hear_path(text) to authenticated;

drop policy if exists song_audio_read on public.song_audio;
create policy song_audio_read on public.song_audio for select to authenticated
  using (private.can_hear(church_id, song_local_id));
-- no insert / update / delete policies: only the reverb-hub function (service role) writes
grant select on public.song_audio to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('repetitii', 'repetitii', false, 52428800, array['audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/mpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists repetitii_read on storage.objects;
create policy repetitii_read on storage.objects for select to authenticated
  using (bucket_id = 'repetitii' and private.can_hear_path(name));
