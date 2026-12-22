-- Probă pentru ciorna feedback.sql (rulează în SQL Editor DUPĂ migrare; anulează totul la sfârșit, nu lasă nimic în bază).
-- Rezultatul corect: M_runde=interzis M_raspunsuri=interzis M_scrie=nu | L_runde=interzis L_raspunsuri=interzis | anon=interzis |
--   functia_raspunsuri=1 functia_runde=1 rescris=1 semn_gresit=nu prea_mare=nu
-- (încercată pe 22 dec. 2026 pe un PostgreSQL 17 local, gol, cu rolurile Supabase făcute de mână; nu pe Supabase.)
-- M = membru, L = lider al aceleiași biserici. Nici liderul nu citește tabelele: rezultatul adunat i-l dă doar funcția.
do $$
declare c uuid; uM uuid := gen_random_uuid(); uL uuid := gen_random_uuid(); rd uuid; r text := ''; n int;
begin
  insert into public.churches (name, city) values ('Biserica de probă feedback', 'Test') returning id into c;
  insert into auth.users (id, aud, role, email) values (uM,'authenticated','authenticated','m@t.invalid'),(uL,'authenticated','authenticated','l@t.invalid');
  insert into public.members (church_id, user_id, role) values (c, uM, 'member'), (c, uL, 'leader');
  insert into public.reverb_feedback (church_id, service_id, title, until, opened_by) values (c, 's1', 'Program de probă', now() + interval '7 days', uL) returning id into rd;
  insert into public.reverb_feedback_answers (round_id, mark, answer) values (rd, 'semn-de-proba-0000001', '{"notes":{"tehnic":4}}');
  insert into public.reverb_feedback_answers (round_id, mark, answer) values (rd, 'semn-de-proba-0000001', '{"notes":{"tehnic":5}}')
    on conflict (round_id, mark) do update set answer = excluded.answer;
  select count(*) into n from public.reverb_feedback_answers where round_id = rd and answer->'notes'->>'tehnic' = '5'; r := r || ' rescris=' || n;
  begin insert into public.reverb_feedback_answers (round_id, mark, answer) values (rd, 'scurt', '{}'); r := r || ' semn_gresit=DA'; exception when others then r := r || ' semn_gresit=nu'; end;
  begin insert into public.reverb_feedback_answers (round_id, mark, answer) values (rd, 'semn-de-proba-0000002', jsonb_build_object('keep', (select string_agg(md5(i::text), '') from generate_series(1, 3000) i))); r := r || ' prea_mare=DA'; exception when others then r := r || ' prea_mare=nu'; end;
  select count(*) into n from public.reverb_feedback; r := ' functia_runde=' || n || r;
  select count(*) into n from public.reverb_feedback_answers; r := ' functia_raspunsuri=' || n || r;
  r := ' |' || r;
  perform set_config('role', 'anon', true); perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin select count(*) into n from public.reverb_feedback_answers; r := ' | anon=' || n || r; exception when others then r := ' | anon=interzis' || r; end;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uL, 'role', 'authenticated')::text, true);
  begin select count(*) into n from public.reverb_feedback_answers; r := ' L_raspunsuri=' || n || r; exception when others then r := ' L_raspunsuri=interzis' || r; end;
  begin select count(*) into n from public.reverb_feedback; r := ' | L_runde=' || n || r; exception when others then r := ' | L_runde=interzis' || r; end;
  perform set_config('request.jwt.claims', json_build_object('sub', uM, 'role', 'authenticated')::text, true);
  begin insert into public.reverb_feedback_answers (round_id, mark, answer) values (rd, 'semn-de-proba-0000003', '{"notes":{"tehnic":1}}'); r := ' M_scrie=DA' || r; exception when others then r := ' M_scrie=nu' || r; end;
  begin select count(*) into n from public.reverb_feedback_answers; r := ' M_raspunsuri=' || n || r; exception when others then r := ' M_raspunsuri=interzis' || r; end;
  begin select count(*) into n from public.reverb_feedback; r := ' M_runde=' || n || r; exception when others then r := ' M_runde=interzis' || r; end;
  raise exception 'REZULTAT:%', r;
end $$;
