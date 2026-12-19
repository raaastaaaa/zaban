begin;
create table if not exists public.rasta_class_grants (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.rasta_class_grants enable row level security;
revoke all on public.rasta_class_grants from public, anon, authenticated;
grant select, delete, insert(user_id) on public.rasta_class_grants to authenticated;
create or replace function public.rasta_class_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists (select 1 from public.profiles p where p.id=auth.uid() and p.is_admin and not p.banned)
    and (auth.jwt()->>'is_anonymous') is distinct from 'true'
$$;
revoke all on function public.rasta_class_admin() from public, anon;
grant execute on function public.rasta_class_admin() to authenticated;
drop policy if exists "Admin manages live class" on public.rasta_class_grants;
create policy "Admin manages live class" on public.rasta_class_grants for all to authenticated
 using (public.rasta_class_admin()) with check (public.rasta_class_admin());
create or replace function public.rasta_class_allowed() returns boolean language sql stable security definer set search_path='' as $$
 select (auth.jwt()->>'is_anonymous') is distinct from 'true' and exists (
  select 1 from public.profiles p where p.id=auth.uid() and not p.banned
   and (p.is_admin or exists (select 1 from public.rasta_class_grants g where g.user_id=p.id))
 )
$$;
revoke all on function public.rasta_class_allowed() from public,anon;
grant execute on function public.rasta_class_allowed() to authenticated;
create table if not exists public.rasta_class_starts(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 started_at timestamptz not null
);
alter table public.rasta_class_starts enable row level security;
revoke all on public.rasta_class_starts from public,anon,authenticated;
create or replace function public.rasta_class_start() returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not public.rasta_class_allowed() then return false; end if;
 insert into public.rasta_class_starts (user_id, started_at) values (auth.uid(),now())
 on conflict(user_id) do update set started_at=now()
 where public.rasta_class_starts.started_at < now() - interval '20 seconds';
 return found;
end;
$$;
revoke all on function public.rasta_class_start() from public,anon;
grant execute on function public.rasta_class_start() to authenticated;
commit;
