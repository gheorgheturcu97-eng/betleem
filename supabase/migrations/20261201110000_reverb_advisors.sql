-- After the 2026-12-01 advisors check:
-- pg_net belongs in the "extensions" schema (security lint 0014); its functions stay in "net", so the reverb-notify
-- cron job keeps working unchanged. song_skips.song_id gets the index its foreign key needs (performance lint 0001).
drop extension if exists pg_net;
create extension pg_net with schema extensions;
create index if not exists song_skips_song_idx on public.song_skips (song_id);
