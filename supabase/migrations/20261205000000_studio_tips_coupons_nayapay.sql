-- Studio additions: NayaPay payout option, booking tips, and creator coupon codes.

-- 1. NayaPay payout method ------------------------------------------------------
-- The 'nayapay' enum value is added in 20261204120000_payment_method_nayapay.sql (must commit first).

alter table public.payout_accounts
  drop constraint if exists payout_accounts_method_check;

alter table public.payout_accounts
  add constraint payout_accounts_method_check
  check (method in ('bank_transfer', 'jazzcash', 'easypaisa', 'nayapay', 'raast'));

-- 2. Fan tips on bookings --------------------------------------------------------
alter table public.bookings
  add column if not exists tip_pkr integer not null default 0 check (tip_pkr >= 0);

-- 3. Creator coupon codes --------------------------------------------------------
create table if not exists public.talent_coupons (
  id           uuid primary key default gen_random_uuid(),
  talent_id    uuid not null references public.talents (id) on delete cascade,
  code         text not null check (code ~ '^[A-Z0-9_-]{3,20}$'),
  discount_pct integer not null check (discount_pct between 5 and 90),
  max_uses     integer check (max_uses > 0),
  used_count   integer not null default 0 check (used_count >= 0),
  expires_at   timestamptz,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (talent_id, code)
);

create index if not exists talent_coupons_talent_idx on public.talent_coupons (talent_id, created_at desc);

drop trigger if exists set_updated_at on public.talent_coupons;
create trigger set_updated_at before update on public.talent_coupons
  for each row execute function public.set_updated_at();

alter table public.talent_coupons enable row level security;

create policy "admin all" on public.talent_coupons
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "owner manage coupons" on public.talent_coupons
  for all to authenticated
  using (talent_id = (select public.current_talent_id()))
  with check (talent_id = (select public.current_talent_id()));

create policy "public read active coupons" on public.talent_coupons
  for select to anon, authenticated
  using (active and (expires_at is null or expires_at > now()));
