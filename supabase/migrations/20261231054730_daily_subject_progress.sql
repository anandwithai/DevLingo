-- Allow a rolling upgrade to v4 daily subject progress. Existing data stays intact.
alter table public.devlingo_progress
  drop constraint devlingo_progress_progress_check,
  add constraint devlingo_progress_progress_check check (
    jsonb_typeof(progress) = 'object'
    and coalesce(progress->>'version', '') in ('3', '4')
    and octet_length(progress::text) <= 1000000
  );

create or replace function public.save_devlingo_progress(p_user uuid, p_revision bigint, p_progress jsonb)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare result bigint;
begin
  if auth.uid() is null or auth.uid() <> p_user then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_progress is null or jsonb_typeof(p_progress) <> 'object'
     or coalesce(p_progress->>'version', '') not in ('3', '4')
     or octet_length(p_progress::text) > 1000000 then
    raise exception 'Invalid progress';
  end if;
  if p_revision = 0 then
    insert into public.devlingo_progress(user_id, revision, progress)
    values (p_user, 1, p_progress) on conflict (user_id) do nothing
    returning revision into result;
  elsif p_revision > 0 then
    update public.devlingo_progress set revision = revision + 1,
      progress = p_progress, updated_at = now()
      where user_id = p_user and revision = p_revision
      -- An old client must not strip the daily-subject goal from v4.
      and not (progress->>'version' = '4' and p_progress->>'version' = '3')
      returning revision into result;
  end if;
  return result; -- null means a different client saved first
end;
$$;
revoke all on function public.save_devlingo_progress(uuid,bigint,jsonb) from public, anon;
grant execute on function public.save_devlingo_progress(uuid,bigint,jsonb) to authenticated;
