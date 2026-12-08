-- R3 (8 Dec 2026): the church's background pictures, the same on all its computers, without Tailscale.
-- Only the computers write and read (through the reverb-hub function, service role); no person reads this directly.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 6291456, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/octet-stream'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.media_files (
  church_id uuid not null references public.churches(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  bytes bigint not null check (bytes > 0 and bytes <= 6291456),
  path text not null,
  updated_at timestamptz not null default now(),
  primary key (church_id, name)
);
alter table public.media_files enable row level security;   -- no policies: only the service role (the function)
grant select, insert, update, delete on public.media_files to service_role;   -- the function works with the service role; this project gives no default grants
