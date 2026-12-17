-- Probă pentru ciorna etapei 2 (rulează în SQL Editor DUPĂ migrare; anulează totul la sfârșit, nu lasă nimic în bază).
-- Rezultatul corect: L_update=0 L_insert=nu | C_update=1
do $$
declare c uuid; uL uuid := gen_random_uuid(); uC uuid := gen_random_uuid(); r text := ''; n int;
begin
  insert into public.churches (name, city) values ('Biserica de probă etapa 2', 'Test') returning id into c;
  insert into auth.users (id, aud, role, email) values (uL,'authenticated','authenticated','l@t.invalid'),(uC,'authenticated','authenticated','c@t.invalid');
  insert into public.members (church_id, user_id, role) values (c, uL, 'leader'), (c, uC, 'coordinator');
  insert into public.plans (church_id, doc) values (c, '{"t":1}');
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uL, 'role', 'authenticated')::text, true);
  update public.plans set doc = '{"rescris":1}' where church_id = c; get diagnostics n = row_count; r := r || ' L_update=' || n;
  begin insert into public.plans (church_id, doc) values (c, '{}'); r := r || ' L_insert=DA'; exception when others then r := r || ' L_insert=nu'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', uC, 'role', 'authenticated')::text, true);
  update public.plans set doc = '{"t":2}' where church_id = c; get diagnostics n = row_count; r := r || ' | C_update=' || n;
  raise exception 'REZULTAT:%', r;
end $$;
