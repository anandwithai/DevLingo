-- Anonymous, short-lived PKCE authorization-code relay. Never stores sessions.
create schema if not exists devlingo_private;
revoke all on schema devlingo_private from public, anon, authenticated;
create table if not exists devlingo_private.login_handoff (
  id text primary key check (id ~ '^[a-f0-9]{64}$'),
  reader_hash bytea not null,
  expires_at timestamptz not null,
  code uuid,
  code_expires_at timestamptz
);
alter table devlingo_private.login_handoff enable row level security;
revoke all on devlingo_private.login_handoff from public, anon, authenticated;
create function public.devlingo_handoff_create(p_id text, p_secret text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or p_secret is null or p_id !~ '^[a-f0-9]{64}$' or p_secret !~ '^[a-f0-9]{64}$' then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(1978210309);
  delete from devlingo_private.login_handoff where expires_at <= pg_catalog.now() or (code_expires_at is not null and code_expires_at <= pg_catalog.now());
  if (select count(*) from devlingo_private.login_handoff) >= 500 then return false; end if;
  insert into devlingo_private.login_handoff(id,reader_hash,expires_at)
  values(p_id,pg_catalog.sha256(pg_catalog.convert_to(p_secret,'UTF8')),pg_catalog.now()+interval '10 minutes') on conflict do nothing;
  return found;
end; $$;
create function public.devlingo_handoff_publish(p_id text, p_code text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or p_code is null or p_id !~ '^[a-f0-9]{64}$' or p_code !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then return false; end if;
  update devlingo_private.login_handoff set code=p_code::uuid,code_expires_at=pg_catalog.now()+interval '2 minutes'
    where id=p_id and expires_at>pg_catalog.now() and code is null;
  return found;
end; $$;
create function public.devlingo_handoff_take(p_id text,p_secret text)
returns text language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  if p_id is null or p_secret is null or p_id !~ '^[a-f0-9]{64}$' or p_secret !~ '^[a-f0-9]{64}$' then return null; end if;
  delete from devlingo_private.login_handoff
   where id=p_id and reader_hash=pg_catalog.sha256(pg_catalog.convert_to(p_secret,'UTF8')) and expires_at>pg_catalog.now()
   and code is not null and code_expires_at>pg_catalog.now() returning code into result;
  return result::text;
end; $$;
create function public.devlingo_handoff_cancel(p_id text,p_secret text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or p_secret is null or p_id !~ '^[a-f0-9]{64}$' or p_secret !~ '^[a-f0-9]{64}$' then return false; end if;
  delete from devlingo_private.login_handoff where id=p_id and reader_hash=pg_catalog.sha256(pg_catalog.convert_to(p_secret,'UTF8'));
  return found;
end; $$;
revoke all on function public.devlingo_handoff_create(text,text),public.devlingo_handoff_publish(text,text),public.devlingo_handoff_take(text,text),public.devlingo_handoff_cancel(text,text) from public, authenticated, anon;
grant execute on function public.devlingo_handoff_create(text,text),public.devlingo_handoff_publish(text,text),public.devlingo_handoff_take(text,text),public.devlingo_handoff_cancel(text,text) to anon;
