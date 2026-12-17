-- CIORNĂ, NEAPLICATĂ (etapa 2, N2b). Se mută în supabase/migrations/ doar după ce proprietarul:
--   1) a probat pe telefon cu ?planFn=1 și a spus că merge;
--   2) a pus din nou funcția reverb-plan pe Supabase (după concertul din 20 dec., are operațiile noi);
--   3) a făcut drumul planFn implicit în apps/web/index.html și l-a publicat;
--   4) a spus „da” la strângerea regulilor de pe plans.
-- Ce face: documentul planului îl mai scriu direct doar coordonatorii. Liderii scriu prin reverb-plan (care verifică fiecare
-- operație cu mayDo); calculatorul bisericii scrie prin reverb-hub. Amândouă folosesc cheia de server, deci RLS nu le oprește.
-- Citirea rămâne neschimbată (membrii citesc).
drop policy if exists plans_write on public.plans;
drop policy if exists plans_update on public.plans;
create policy plans_write on public.plans for insert to authenticated with check (private.has_role(church_id, 'coordinator'));
create policy plans_update on public.plans for update to authenticated
  using (private.has_role(church_id, 'coordinator')) with check (private.has_role(church_id, 'coordinator'));

-- CALEA DE ÎNTOARCERE (dacă ceva nu merge duminică dimineața), rulată în SQL Editor:
--   drop policy plans_write on public.plans; drop policy plans_update on public.plans;
--   create policy plans_write on public.plans for insert to authenticated with check (private.has_role(church_id, 'leader'));
--   create policy plans_update on public.plans for update to authenticated
--     using (private.has_role(church_id, 'leader')) with check (private.has_role(church_id, 'leader'));
