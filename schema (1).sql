-- For a later phase (Postgres/SQLite). Not used by Phase 1.
create table leads(
 id text primary key, name text not null, category text, country text, city text,
 email text, phone text, website text,
 status text not null default 'unchecked' check(status in('unchecked','working','missing','broken','outdated')),
 evidence text, checked_at date, source text, hint text,
 do_not_contact boolean not null default false, created_at date not null);
