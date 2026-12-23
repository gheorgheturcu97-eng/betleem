-- 🔑 23 Dec 2026: the short code can now be made by the coordinator, on the phone (not only by a computer already linked),
-- so it says which computer it is for: the church's own computer (main) or one more (a laptop at home).
-- Nothing else changes: the codes stay hashes, used once, touched only by the functions (service role).
alter table public.hub_codes add column if not exists main boolean not null default false;
