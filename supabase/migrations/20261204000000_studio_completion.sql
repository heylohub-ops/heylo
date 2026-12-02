-- Creator Studio, final pieces: review replies, sample videos, live booking updates.

-- 1. Review replies ------------------------------------------------------------
alter table public.reviews
  add column reply text check (char_length(reply) <= 1000),
  add column replied_at timestamptz;

-- Authors can update their own review, so the guard must also protect the reply columns.
create or replace function public.reviews_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_privileged() and (
       new.is_published is distinct from old.is_published
       or new.booking_id is distinct from old.booking_id
       or new.customer_id is distinct from old.customer_id
       or new.talent_id is distinct from old.talent_id
       or new.reply is distinct from old.reply
       or new.replied_at is distinct from old.replied_at) then
    raise exception 'Field is managed by HEYLO admins' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- An empty reply removes the reply.
create or replace function public.talent_reply_to_review(p_review_id uuid, p_reply text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cleaned text := nullif(left(btrim(coalesce(p_reply, '')), 1000), '');
begin
  update public.reviews
     set reply = cleaned,
         replied_at = case when cleaned is null then null else now() end
   where id = p_review_id
     and talent_id = (select public.current_talent_id());
  if not found then
    raise exception 'Review not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.talent_reply_to_review(uuid, text) from public, anon;
grant execute on function public.talent_reply_to_review(uuid, text) to authenticated;

-- 2. Sample videos --------------------------------------------------------------
-- Files live in the public `samples` bucket under <talent id>/ (storage policies already exist).
create table public.talent_samples (
  id           uuid primary key default gen_random_uuid(),
  talent_id    uuid not null references public.talents (id) on delete cascade,
  storage_path text not null unique,
  caption      text check (char_length(caption) <= 120),
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create index talent_samples_talent_idx on public.talent_samples (talent_id, sort_order, created_at);

alter table public.talent_samples enable row level security;

create policy "admin all" on public.talent_samples
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "public read samples" on public.talent_samples
  for select to anon, authenticated
  using (exists (select 1 from public.talents t where t.id = talent_id and t.status = 'approved'));
create policy "owner read samples" on public.talent_samples
  for select to authenticated using (talent_id = (select public.current_talent_id()));
create policy "owner manage samples" on public.talent_samples
  for all to authenticated
  using (talent_id = (select public.current_talent_id()))
  with check (talent_id = (select public.current_talent_id()));

-- 3. Live updates ---------------------------------------------------------------
-- Realtime applies RLS, so a creator only receives changes to their own bookings.
do $$
begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then
  null;
end $$;
