-- ⏰ Reminders from the server, 3 times a day, even with the phone closed.
-- pg_cron calls the reverb-notify function (action "cron") at 07:00, 13:00 and 19:00 Romanian winter time
-- (05/11/17 UTC; in summer it is one hour later). The function sends "Ai fost programat" to the newly placed
-- and "Nu ai răspuns la programare" to whoever has not answered on the day before / the day of the service.
-- push_nag: which reminder already went out (person + part of the day), read only by the functions, kept 3 days.
-- cron_secret: made here, kept in app_secrets (no API access); only the database and the function know it.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.push_nag (
  church_id  uuid not null references public.churches(id) on delete cascade,
  person_id  text not null,
  slot       text not null check (length(slot) < 20),      -- "2026-12-05#0" = day + morning/noon/evening
  at         timestamptz not null default now(),
  primary key (church_id, person_id, slot)
);
create index if not exists push_nag_at_idx on public.push_nag (at);
alter table public.push_nag enable row level security;
revoke all on public.push_nag from anon, authenticated;
grant select, insert, update, delete on public.push_nag to service_role;

insert into public.app_secrets (name, value)
values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (name) do nothing;

-- the job reads the secret at run time, so it never appears in cron.job
select cron.unschedule(jobid) from cron.job where jobname = 'reverb-notify';
select cron.schedule('reverb-notify', '0 5,11,17 * * *', $job$
  select net.http_post(
    url     := 'https://wkkqvlnjauwpnuiwldem.supabase.co/functions/v1/reverb-notify',
    headers := jsonb_build_object('content-type', 'application/json',
                 'x-reverb-cron', (select value from public.app_secrets where name = 'cron_secret')),
    body    := '{"action":"cron"}'::jsonb,
    timeout_milliseconds := 60000);
$job$);
