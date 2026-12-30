-- One versioned progress snapshot per authenticated user.
create table public.devlingo_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  progress jsonb not null check (jsonb_typeof(progress) = 'object' and progress->>'version' = '3' and octet_length(progress::text) <= 1000000),
  updated_at timestamptz not null default now()
);
alter table public.devlingo_progress enable row level security;
revoke all on public.devlingo_progress from anon, authenticated;
grant select on public.devlingo_progress to authenticated;
create policy "Read own progress" on public.devlingo_progress for select to authenticated using (auth.uid() = user_id);

-- Compare-and-swap is the only write path. Reject cross-account access
-- explicitly, including an old client's queued update after signing out.
create function public.save_devlingo_progress(p_user uuid, p_revision bigint, p_progress jsonb)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare result bigint;
begin
  if auth.uid() is null or auth.uid() <> p_user then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_progress is null or jsonb_typeof(p_progress) <> 'object'
     or p_progress->>'version' is distinct from '3'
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
      returning revision into result;
  end if;
  return result; -- null means a different client saved first
end;
$$;
revoke all on function public.save_devlingo_progress(uuid,bigint,jsonb) from public, anon;
grant execute on function public.save_devlingo_progress(uuid,bigint,jsonb) to authenticated;
