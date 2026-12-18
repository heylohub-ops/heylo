-- Creator engagement metrics: profile views and social posts shared.

-- 1. Profile views -------------------------------------------------------------
create table if not exists public.talent_profile_views (
  id         bigint generated always as identity primary key,
  talent_id  uuid not null references public.talents (id) on delete cascade,
  viewer_id  uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists talent_profile_views_talent_idx
  on public.talent_profile_views (talent_id);

alter table public.talent_profile_views enable row level security;

drop policy if exists "admin all" on public.talent_profile_views;
create policy "admin all" on public.talent_profile_views
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "owner read profile views" on public.talent_profile_views;
create policy "owner read profile views" on public.talent_profile_views
  for select to authenticated using (talent_id = (select public.current_talent_id()));

-- 2. Posts shared --------------------------------------------------------------
create table if not exists public.talent_post_shares (
  id         bigint generated always as identity primary key,
  talent_id  uuid not null references public.talents (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists talent_post_shares_talent_idx
  on public.talent_post_shares (talent_id);

alter table public.talent_post_shares enable row level security;

drop policy if exists "admin all" on public.talent_post_shares;
create policy "admin all" on public.talent_post_shares
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "owner read post shares" on public.talent_post_shares;
create policy "owner read post shares" on public.talent_post_shares
  for select to authenticated using (talent_id = (select public.current_talent_id()));

-- 3. Recording functions -------------------------------------------------------
-- Called by anyone viewing an approved creator's public profile. The creator's own views are ignored.
create or replace function public.record_profile_view(p_slug text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_talent_id uuid;
  v_owner_id  uuid;
begin
  select id, user_id into v_talent_id, v_owner_id
    from public.talents
   where slug = p_slug
     and status = 'approved';
  if v_talent_id is null then
    return;
  end if;
  if auth.uid() is not null and auth.uid() = v_owner_id then
    return;
  end if;
  insert into public.talent_profile_views (talent_id, viewer_id)
  values (v_talent_id, auth.uid());
end;
$$;

revoke all on function public.record_profile_view(text) from public;
grant execute on function public.record_profile_view(text) to anon, authenticated;

-- Called by a signed-in creator when they share a social post from Studio.
create or replace function public.record_talent_post_share()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_talent_id uuid := public.current_talent_id();
begin
  if v_talent_id is null then
    raise exception 'Not a creator account' using errcode = '42501';
  end if;
  insert into public.talent_post_shares (talent_id) values (v_talent_id);
end;
$$;

revoke all on function public.record_talent_post_share() from public, anon;
grant execute on function public.record_talent_post_share() to authenticated;
