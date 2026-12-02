-- 🎧 Repetițiile mele, pachetul 2 (2026-12-02): the phone plays Click / Guide / Trupa on separate faders and follows the
-- song's sections. Backup before: backup_20261202.song_audio_pachet2 (the 4 rows that were online).
--  1. two new kinds of rehearsal file: 'click' (the click track alone) and 'band' (the tracks chosen for "Trupa", summed
--     on the church computer). 'full' stays the whole mix (it plays with the screen locked), 'track' a fader of its own.
--  2. songs.map: where each section of the song starts on its tracks (seconds), sent by the church computer from the
--     MD&TRACK Song Map; only small numbers and section names, never lyrics or audio. Read with the song (same RLS).
alter table public.song_audio drop constraint song_audio_kind_check;
alter table public.song_audio add constraint song_audio_kind_check
  check (kind in ('guide', 'instrumental', 'full', 'track', 'click', 'band'));

alter table public.songs add column if not exists map jsonb;
alter table public.songs add constraint songs_map_size check (map is null or (jsonb_typeof(map) = 'object' and pg_column_size(map) < 16384));
