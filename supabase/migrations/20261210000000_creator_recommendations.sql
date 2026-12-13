-- User recommendations: fans can suggest creators/celebrities they want on HEYLO.

create table if not exists public.creator_recommendations (
  id                uuid primary key default gen_random_uuid(),
  submitted_by      uuid references public.profiles (id) on delete set null,
  creator_name      text not null check (char_length(btrim(creator_name)) between 2 and 120),
  category_slug     text,
  social_handle     text,
  reason            text check (reason is null or char_length(reason) <= 1000),
  recommender_name  text,
  recommender_email text,
  status            text not null default 'new'
                    check (status in ('new', 'reviewing', 'invited', 'joined', 'dismissed')),
  admin_notes       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists creator_recommendations_status_idx
  on public.creator_recommendations (status, created_at desc);

drop trigger if exists set_updated_at on public.creator_recommendations;
create trigger set_updated_at before update on public.creator_recommendations
  for each row execute function public.set_updated_at();

alter table public.creator_recommendations enable row level security;

drop policy if exists "admin all" on public.creator_recommendations;
create policy "admin all" on public.creator_recommendations
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "anyone can recommend creator" on public.creator_recommendations;
create policy "anyone can recommend creator" on public.creator_recommendations
  for insert to anon, authenticated
  with check (
    status = 'new'
    and admin_notes is null
    and (submitted_by is null or submitted_by = (select auth.uid()))
  );

drop policy if exists "submitters read own recommendations" on public.creator_recommendations;
create policy "submitters read own recommendations" on public.creator_recommendations
  for select to authenticated
  using (submitted_by = (select auth.uid()));
