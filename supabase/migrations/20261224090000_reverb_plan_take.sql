-- 🙋 A person takes a place himself (24 Dec 2026): a free place, or the place of someone who said "nu pot"
-- (declined, or asked to be taken off). Only where the church switched "locuri" on (plans.doc -> profile -> on).
-- The rule is canTake() in plan.js, line by line: change both together.
--   who may: someone in this church who has that post, is not on the program that day, did not block the day and
--   is under his own monthly limit. Nobody takes a place for another person: the person is always the caller.
-- Returns null when it worked, else the reason in words (like reverb_plan_answer).
create or replace function public.reverb_plan_take(c uuid, service text, place text) returns text
language plpgsql security definer set search_path = '' as $$
declare me text := public.reverb_me(c); d jsonb; i int; s jsonb; a jsonb; v jsonb; pos jsonb;
  pid text := split_part(place, '#', 1); slot int; need int; was text; day text; mx int; n int; no jsonb;
begin
  if me is null then return 'Nu ești în această biserică'; end if;
  if place !~ '^[^#]{1,40}#\d{1,2}$' then return 'Locul nu există'; end if;
  slot := split_part(place, '#', 2)::int;
  select doc into d from public.plans where church_id = c for update;
  if d is null then return 'Nu există program'; end if;
  if not coalesce(d #> '{profile,on}' ? 'locuri', false) then return 'Biserica nu a pornit încă „locurile care se iau singure”.'; end if;
  select ord - 1, x into i, s from jsonb_array_elements(d->'services') with ordinality t(x, ord) where x->>'id' = service;
  if i is null or coalesce((s->>'archived')::boolean, false) then return 'Serviciul nu mai există'; end if;
  day := left(s->>'date', 10);
  if day < to_char(now() at time zone 'utc', 'YYYY-MM-DD') then return 'Serviciul a trecut'; end if;
  select p into pos from jsonb_array_elements(coalesce(d->'departments', '[]')) dep, jsonb_array_elements(coalesce(dep->'positions', '[]')) p where p->>'id' = pid limit 1;
  if pos is null then return 'Locul nu există'; end if;
  a := s #> array['assignments', place];
  need := coalesce((s #>> array['need', pid])::int, case when coalesce((pos->>'optional')::boolean, false) then 0 else coalesce((pos->>'needed')::int, 0) end);
  if a is null and slot >= need then return 'Locul nu există'; end if;
  if a is not null and (a->>'volunteer' = me or coalesce(a->>'status', '') not in ('declined', 'leave')) then return 'Locul e ocupat'; end if;
  select x into v from jsonb_array_elements(coalesce(d->'volunteers', '[]')) x where x->>'id' = me;
  if v is null or not coalesce(v->'positions' ? pid, false) then return 'Locul e pentru „' || coalesce(pos->>'name', '') || '”, iar tu nu ai postul acesta. Vorbește cu liderul.'; end if;
  if exists (select 1 from jsonb_each(coalesce(s->'assignments', '{}')) e where e.key <> place and e.value->>'volunteer' = me and coalesce(e.value->>'status', '') <> 'declined')
    then return 'Ești deja pe program în ziua asta.'; end if;
  if exists (select 1 from jsonb_each(coalesce(s->'assignments', '{}')) e where e.key <> place and e.value->>'volunteer' = me and split_part(e.key, '#', 1) = pid)
    then return 'La postul acesta ai spus că nu poți. Dacă poți totuși, apasă „Pot” la locul tău.'; end if;
  if coalesce(v->'away' ? day, false) then return 'Ai blocat ziua asta'; end if;
  mx := coalesce((v->>'maxPerMonth')::int, 0);
  if mx > 0 then
    select count(*) into n from jsonb_array_elements(d->'services') x
      where left(x->>'date', 7) = left(s->>'date', 7) and x->>'id' <> service
        and exists (select 1 from jsonb_each(coalesce(x->'assignments', '{}')) e where e.value->>'volunteer' = me and coalesce(e.value->>'status', '') <> 'declined');
    if n >= mx then return 'Slujești maxim ' || mx || case when mx = 1 then ' dată' else ' ori' end || ' pe lună (limita ta)'; end if;
  end if;
  was := a->>'volunteer';
  no := coalesce(s->'no', '[]') - me;
  if was is not null and not no ? was then no := no || to_jsonb(was); end if;
  s := jsonb_set(s, array['assignments'], coalesce(s->'assignments', '{}') || jsonb_build_object(place,
    jsonb_build_object('volunteer', me, 'status', 'confirmed', 'took', true) || case when was is null then '{}'::jsonb else jsonb_build_object('from', was) end));
  if jsonb_array_length(no) > 0 then s := jsonb_set(s, '{no}', no); else s := s - 'no'; end if;
  d := jsonb_set(d, array['services', i::text], s);
  update public.plans set doc = d, version = version + 1, updated_at = now(), updated_by = (select auth.uid()) where church_id = c;
  insert into public.plan_ops (church_id, op, user_id) values (c, jsonb_build_object('op', 'takePlace', 'id', service, 'place', place, 'person', me, 'from', was), (select auth.uid()));
  return null;
end $$;

revoke all on function public.reverb_plan_take(uuid, text, text) from public, anon;
grant execute on function public.reverb_plan_take(uuid, text, text) to authenticated;
