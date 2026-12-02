-- 🎧 Repetițiile mele: the reverb-hub function (service_role) must write song_audio; this project gives new tables no
-- default rights, so the first upload failed with "permission denied for table song_audio". Members only read (RLS).
grant select, insert, update, delete on public.song_audio to service_role;
revoke truncate, trigger, references on public.song_audio from anon, authenticated;
revoke all on public.song_audio from anon;
