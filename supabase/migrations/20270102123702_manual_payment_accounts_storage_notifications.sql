-- 1. Receiving bank / wallet accounts configurable by Admin in platform_settings
alter table public.platform_settings
  add column if not exists jazzcash_account_title   text not null default '',
  add column if not exists jazzcash_account_number  text not null default '',
  add column if not exists easypaisa_account_title  text not null default '',
  add column if not exists easypaisa_account_number text not null default '',
  add column if not exists bank_name                text not null default '',
  add column if not exists bank_account_title       text not null default '',
  add column if not exists bank_account_number      text not null default '',
  add column if not exists bank_iban                text not null default '',
  add column if not exists manual_payment_note      text not null default '';

-- 2. Private storage bucket for customer payment screenshots + updated delivery upload policy
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-proofs',
  'payment-proofs',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "payment-proofs: customer upload" on storage.objects;
create policy "payment-proofs: customer upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and exists (
      select 1 from public.bookings b
       where b.id::text = (storage.foldername(name))[1]
         and b.customer_id = (select auth.uid())
         and b.status = 'pending_payment'
    )
  );

drop policy if exists "payment-proofs: customer or admin read" on storage.objects;
create policy "payment-proofs: customer or admin read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (
      public.is_admin()
      or exists (
        select 1 from public.bookings b
         where b.id::text = (storage.foldername(name))[1]
           and b.customer_id = (select auth.uid())
      )
    )
  );

drop policy if exists "deliveries: talent upload" on storage.objects;
create policy "deliveries: talent upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'deliveries'
    and exists (
      select 1 from public.bookings b
       where b.id::text = (storage.foldername(name))[1]
         and b.talent_id = (select public.current_talent_id())
         and b.status in ('paid', 'accepted', 'in_progress')
    )
  );

-- 3. In-app notifications table (with RLS)
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete cascade,
  kind       text not null,
  title      text not null,
  body       text not null,
  href       text not null,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, read_at, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "notifications: read own" on public.notifications;
create policy "notifications: read own" on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "notifications: mark own read" on public.notifications;
create policy "notifications: mark own read" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 4. Booking transitions for Request -> Accept -> Payment Proof Review -> Paid -> Delivery
insert into public.booking_transitions (from_status, to_status) values
  ('requested',            'pending_payment'),
  ('requested',            'paid'),
  ('requested',            'declined'),
  ('requested',            'cancelled'),
  ('requested',            'expired'),
  ('pending_payment',      'payment_under_review'),
  ('payment_under_review', 'paid'),
  ('payment_under_review', 'pending_payment'),
  ('payment_under_review', 'cancelled'),
  ('paid',                 'delivered')
on conflict do nothing;
