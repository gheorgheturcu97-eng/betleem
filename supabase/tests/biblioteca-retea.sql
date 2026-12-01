-- „Biblioteca rețelei” (migrarea 20261201100000) + amintirile de pe server (20261201090000). Rulează în SQL Editor.
-- Face oameni și date de probă, verifică regulile și ANULEAZĂ totul (se termină cu o eroare care conține rezultatul).
-- Rezultatul corect (2026-12-01):
--   R_new_before=0 R_take_all=2 R_new_after=1 R_take_one=1 R_new_end=0 R_mother_edit=0 R_copy_edit=1 R_betleem_same=da
--   R_bad_source=nu R_private_source=nu | M_take=nu M_skip=nu | O_take=nu O_new=0 | B_take=nu | nag_read=interzis secret_read=interzis
-- R = lider Rhema, M = membru Rhema (fără Închinare), O = lider al unei biserici din afara rețelei, B = lider Betleem.
do $$
declare
  betleem uuid := (select id from public.churches where name = 'Betleem');
  rhema uuid := (select id from public.churches where name = 'Rhema');
  outside uuid; uR uuid := gen_random_uuid(); uM uuid := gen_random_uuid(); uO uuid := gen_random_uuid(); uB uuid := gen_random_uuid();
  s1 uuid; s2 uuid; s3 uuid; sx uuid; mine uuid; r text := ''; n int; t text;
begin
  insert into public.churches (name, city) values ('Biserica din afară', 'Test') returning id into outside;
  insert into auth.users (id, aud, role, email) values (uR,'authenticated','authenticated','r@t.invalid'),(uM,'authenticated','authenticated','m@t.invalid'),(uO,'authenticated','authenticated','o@t.invalid'),(uB,'authenticated','authenticated','b@t.invalid');
  insert into public.members (church_id, user_id, role) values (rhema, uR, 'leader'), (rhema, uM, 'member'), (outside, uO, 'leader'), (betleem, uB, 'leader');
  insert into public.songs (church_id, local_id, title, body, created_at) values (betleem, 'L1', 'Unu', 'a', now() - interval '2 days') returning id into s1;
  insert into public.songs (church_id, local_id, title, body, created_at) values (betleem, 'L2', 'Doi', 'b', now() - interval '2 days') returning id into s2;
  insert into public.songs (church_id, title, body) values (outside, 'Privată', 'p') returning id into sx;
  perform set_config('role', 'authenticated', true);
  -- R: before taking anything the „noi” list is empty; then the whole library, then one new mother song
  perform set_config('request.jwt.claims', json_build_object('sub', uR, 'role', 'authenticated')::text, true);
  select count(*) into n from public.reverb_library_new(rhema); r := r || 'R_new_before=' || n;
  select public.reverb_song_take(rhema) into n; r := r || ' R_take_all=' || n;
  perform set_config('role', 'postgres', true);
  insert into public.songs (church_id, local_id, title, body, created_at) values (betleem, 'L3', 'Trei (nouă)', 'c', now() + interval '1 minute') returning id into s3;   -- one transaction = one now()
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.reverb_library_new(rhema); r := r || ' R_new_after=' || n;
  select public.reverb_song_take(rhema, array[s3]) into n; r := r || ' R_take_one=' || n;
  select count(*) into n from public.reverb_library_new(rhema); r := r || ' R_new_end=' || n;
  update public.songs set body = 'schimbat' where id = s1; get diagnostics n = row_count; r := r || ' R_mother_edit=' || n;
  select id into mine from public.songs where church_id = rhema and source_id = s1;
  update public.songs set body = 'al nostru' where id = mine; get diagnostics n = row_count; r := r || ' R_copy_edit=' || n;
  select case when body = 'a' then 'da' else 'NU' end into t from public.songs where id = s1; r := r || ' R_betleem_same=' || t;
  begin insert into public.songs (church_id, title, body, source_id) values (rhema, 'x', 'x', mine); r := r || ' R_bad_source=DA'; exception when others then r := r || ' R_bad_source=nu'; end;
  begin insert into public.songs (church_id, title, body, source_id) values (rhema, 'x', 'x', sx); r := r || ' R_private_source=DA'; exception when others then r := r || ' R_private_source=nu'; end;
  -- M: a plain member may read, not take or refuse
  perform set_config('request.jwt.claims', json_build_object('sub', uM, 'role', 'authenticated')::text, true);
  begin perform public.reverb_song_take(rhema, array[s2]); r := r || ' | M_take=DA'; exception when others then r := r || ' | M_take=nu'; end;
  begin insert into public.song_skips (church_id, song_id) values (rhema, s2); r := r || ' M_skip=DA'; exception when others then r := r || ' M_skip=nu'; end;
  -- O: a church outside the network gets nothing from Betleem
  perform set_config('request.jwt.claims', json_build_object('sub', uO, 'role', 'authenticated')::text, true);
  begin perform public.reverb_song_take(outside); r := r || ' | O_take=DA'; exception when others then r := r || ' | O_take=nu'; end;
  select count(*) into n from public.reverb_library_new(outside); r := r || ' O_new=' || n;
  -- B: the mother church has no mother
  perform set_config('request.jwt.claims', json_build_object('sub', uB, 'role', 'authenticated')::text, true);
  begin perform public.reverb_song_take(betleem); r := r || ' | B_take=DA'; exception when others then r := r || ' | B_take=nu'; end;
  begin select count(*) into n from public.push_nag; r := r || ' | nag_read=' || n; exception when others then r := r || ' | nag_read=interzis'; end;
  begin select count(*) into n from public.app_secrets; r := r || ' secret_read=' || n; exception when others then r := r || ' secret_read=interzis'; end;
  raise exception 'REZULTAT:%', r;
end $$;
