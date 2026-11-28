-- =============================================================================
-- HEYLO initial schema
-- Personalised video marketplace (Pakistan). All money is integer PKR (no paisa).
--
-- Write model (see docs/ARCHITECTURE.md "Roles and RLS"):
--   * Self-service tables (profiles, talents, services, talent_categories,
--     reviews, favorites, support_tickets) are writable by their owner under RLS.
--     Guard triggers stop owners changing privileged columns (role, status,
--     verification, ratings, moderation flags).
--   * Money/state tables (bookings, booking_events, payments, deliveries,
--     ledger_entries, payouts, platform_settings) are read-only for users.
--     They are written by trusted server code using the service-role key, or by
--     admins. Prices are never accepted from the client.
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;

-- -----------------------------------------------------------------------------
-- Enums. Add values with `alter type ... add value`; values cannot be removed,
-- so anything likely to churn (occasions, categories, payment providers) is a
-- lookup table or text column instead.
-- -----------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'talent', 'admin');

create type public.talent_status as enum ('draft', 'pending_review', 'approved', 'suspended');

create type public.service_kind as enum ('video', 'voice', 'live');

create type public.booking_status as enum (
  'pending_payment', -- created, waiting for gateway confirmation
  'paid',            -- money captured, waiting for talent to accept
  'accepted',
  'in_progress',
  'delivered',       -- video uploaded, customer can watch; auto-completes after a window
  'completed',       -- final; talent earning is posted to the ledger
  'declined',        -- talent said no            -> refund
  'expired',         -- missed due_at / not paid  -> refund (if paid)
  'cancelled',       -- customer/admin cancelled  -> refund (if paid)
  'refunded',        -- final
  'disputed'         -- customer raised an issue after delivery; admin resolves
);

create type public.payment_method as enum ('jazzcash', 'easypaisa', 'raast', 'bank_transfer', 'card');

create type public.payment_kind as enum ('charge', 'refund');

create type public.payment_status as enum ('initiated', 'pending', 'succeeded', 'failed', 'cancelled');

create type public.ledger_entry_type as enum ('earning', 'reversal', 'payout', 'adjustment');

create type public.payout_status as enum ('pending', 'processing', 'paid', 'failed', 'cancelled');

create type public.ticket_status as enum ('open', 'pending', 'resolved', 'closed');

create type public.ticket_priority as enum ('low', 'normal', 'high', 'urgent');

-- -----------------------------------------------------------------------------
-- Generic helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- =============================================================================
-- Tables
-- =============================================================================

-- 1:1 with auth.users. Created by handle_new_user(). Role defaults to customer;
-- only admins / service role can change it (see profiles_guard).
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.user_role not null default 'customer',
  full_name   text,
  email       text,
  phone       text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role) where role <> 'customer';

-- Security-definer helpers. They bypass RLS on profiles/talents, which is what
-- prevents recursive policies (a profiles policy that queried profiles would loop).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- True for trusted callers: service role, postgres, other security-definer code,
-- or an admin user. Deliberately NOT security definer: it inspects current_user,
-- which PostgREST sets to 'anon' / 'authenticated' for client requests.
create or replace function public.is_privileged()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user not in ('anon', 'authenticated') or public.is_admin();
$$;

-- A user owns at most one talent row (talents.user_id is unique).
create table public.talents (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null unique references public.profiles (id) on delete cascade,
  slug                      text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name              text not null,
  headline                  text,                -- short line on cards, e.g. "Actor, Humsafar"
  bio                       text,
  avatar_path               text,                -- path in `avatars` bucket
  cover_path                text,
  social_links              jsonb not null default '{}'::jsonb,
  status                    public.talent_status not null default 'draft',
  is_verified               boolean not null default false, -- verification badge (admin-set)
  is_featured               boolean not null default false,
  is_demo                   boolean not null default false, -- "Demo creator" label
  accepting_requests        boolean not null default true,  -- "Available now"
  away_until                timestamptz,                    -- vacation mode
  response_time_hours       integer check (response_time_hours > 0),
  -- Per-talent commission deal; null = use platform_settings.platform_fee_pct.
  platform_fee_pct_override numeric(5, 2) check (platform_fee_pct_override between 0 and 100),
  -- Denormalised from published reviews by refresh_talent_rating().
  rating_avg                numeric(3, 2) not null default 0,
  rating_count              integer not null default 0,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create index talents_approved_idx on public.talents (is_featured desc, rating_avg desc) where status = 'approved';
create index talents_name_trgm_idx on public.talents using gin (display_name extensions.gin_trgm_ops);

create or replace function public.current_talent_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.talents where user_id = (select auth.uid());
$$;

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null,
  description text,
  icon        text,          -- lucide icon name
  sort_order  integer not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.talent_categories (
  talent_id   uuid not null references public.talents (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  is_primary  boolean not null default false,
  primary key (talent_id, category_id)
);

create index talent_categories_category_idx on public.talent_categories (category_id);
create unique index talent_categories_one_primary_idx on public.talent_categories (talent_id) where is_primary;

-- Lookup table rather than enum: marketing will add occasions (wedding, exams...).
create table public.occasions (
  slug       text primary key check (slug ~ '^[a-z0-9]+(_[a-z0-9]+)*$'),
  label      text not null,
  emoji      text,
  sort_order integer not null default 0,
  active     boolean not null default true
);

-- Reference data required by the bookings FK, so it ships with the migration
-- (seed.sql only runs on local `supabase db reset`).
insert into public.occasions (slug, label, emoji, sort_order) values
  ('birthday',          'Birthday',              '🎂', 10),
  ('love_celebrations', 'Love & celebrations',   '💖', 20),
  ('motivation',        'Motivation',            '💪', 30),
  ('just_because',      'Just because',          '✨', 40),
  ('eid',               'Eid',                   '🌙', 50),
  ('roast',             'Roast',                 '🔥', 60),
  ('other',             'Something else',        null, 99)
on conflict (slug) do nothing;

-- A talent's offerings. Urgent is a separate service row with its own price,
-- so no multiplier is hard-coded. Standard services use delivery_hours; urgent
-- ones use delivery_minutes (1-60), matching the prototype's urgent tier.
create table public.services (
  id               uuid primary key default gen_random_uuid(),
  talent_id        uuid not null references public.talents (id) on delete cascade,
  kind             public.service_kind not null default 'video',
  title            text not null,
  description      text,
  price_pkr        integer not null check (price_pkr > 0),
  is_urgent        boolean not null default false,
  delivery_hours   integer check (delivery_hours > 0),
  delivery_minutes integer check (delivery_minutes between 1 and 60),
  daily_limit      integer check (daily_limit > 0), -- null = unlimited
  active           boolean not null default true,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint services_delivery_window_chk check (
    (is_urgent and delivery_minutes is not null and delivery_hours is null)
    or (not is_urgent and delivery_hours is not null and delivery_minutes is null)
  )
);

create index services_talent_idx on public.services (talent_id, sort_order) where active;

create table public.bookings (
  id                 uuid primary key default gen_random_uuid(),
  -- Human-friendly reference for support / payment narration, e.g. HL-3F9A1C2B.
  ref_code           text not null unique
                     default ('HL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  customer_id        uuid not null references public.profiles (id) on delete restrict,
  talent_id          uuid not null references public.talents (id) on delete restrict,
  service_id         uuid references public.services (id) on delete set null,
  -- Snapshots so later edits to the service don't rewrite history.
  service_kind       public.service_kind not null,
  service_title      text not null,
  is_urgent          boolean not null default false,
  delivery_minutes   integer not null check (delivery_minutes > 0),
  -- Request details
  recipient_name     text not null,
  from_name          text,
  occasion           text not null references public.occasions (slug),
  instructions       text not null check (char_length(instructions) <= 2000),
  is_gift            boolean not null default false,
  allow_public_share boolean not null default false, -- customer lets talent use video as a sample
  status             public.booking_status not null default 'pending_payment',
  -- Money (integer PKR).
  --   subtotal_pkr     = service price at booking time
  --   customer_fee_pkr = optional processing fee charged on top (0 at launch)
  --   total_pkr        = what the customer pays
  --   platform_fee_pkr = HEYLO commission, taken out of the subtotal
  --   talent_earnings_pkr = subtotal - commission (posted to ledger on completion)
  subtotal_pkr       integer not null check (subtotal_pkr >= 0),
  customer_fee_pkr   integer not null default 0 check (customer_fee_pkr >= 0),
  total_pkr          integer not null,
  platform_fee_pct   numeric(5, 2) not null check (platform_fee_pct between 0 and 100),
  platform_fee_pkr   integer not null,
  talent_earnings_pkr integer generated always as (subtotal_pkr - platform_fee_pkr) stored,
  -- Lifecycle timestamps (set by bookings_before_update)
  due_at             timestamptz,  -- paid_at + delivery_minutes
  paid_at            timestamptz,
  accepted_at        timestamptz,
  delivered_at       timestamptz,
  completed_at       timestamptz,
  closed_at          timestamptz,  -- declined / expired / cancelled / refunded
  decline_reason     text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint bookings_total_chk check (total_pkr = subtotal_pkr + customer_fee_pkr),
  constraint bookings_fee_chk check (platform_fee_pkr between 0 and subtotal_pkr)
);

create index bookings_customer_idx on public.bookings (customer_id, created_at desc);
create index bookings_talent_idx on public.bookings (talent_id, status, due_at);
-- For the expiry / auto-complete jobs.
create index bookings_open_due_idx on public.bookings (status, due_at)
  where status in ('pending_payment', 'paid', 'accepted', 'in_progress', 'delivered');

-- Allowed status transitions, as data so the state machine can change without
-- rewriting trigger code. Enforced by bookings_before_update.
create table public.booking_transitions (
  from_status public.booking_status not null,
  to_status   public.booking_status not null,
  primary key (from_status, to_status)
);

insert into public.booking_transitions (from_status, to_status) values
  ('pending_payment', 'paid'),
  ('pending_payment', 'cancelled'),
  ('pending_payment', 'expired'),
  ('paid',            'accepted'),
  ('paid',            'declined'),
  ('paid',            'expired'),
  ('paid',            'cancelled'),
  ('accepted',        'in_progress'),
  ('accepted',        'delivered'),
  ('accepted',        'expired'),
  ('accepted',        'cancelled'),
  ('in_progress',     'delivered'),
  ('in_progress',     'expired'),
  ('in_progress',     'cancelled'),
  ('delivered',       'completed'),
  ('delivered',       'disputed'),
  ('disputed',        'completed'),
  ('disputed',        'refunded'),
  ('declined',        'refunded'),
  ('expired',         'refunded'),
  ('cancelled',       'refunded');

-- Append-only audit trail. Status changes are written automatically by
-- bookings_after_update; app code may add notes/messages.
create table public.booking_events (
  id          bigint generated always as identity primary key,
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  actor_id    uuid references public.profiles (id) on delete set null, -- null = system
  type        text not null,   -- 'created' | 'status_changed' | 'note' | ...
  from_status public.booking_status,
  to_status   public.booking_status,
  is_internal boolean not null default false, -- admin-only notes
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index booking_events_booking_idx on public.booking_events (booking_id, created_at);

-- One row per gateway attempt or refund. provider is text (not enum) so new
-- gateways need no migration. (provider, provider_ref) is unique, which makes
-- webhook handling idempotent.
create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  booking_id   uuid not null references public.bookings (id) on delete restrict,
  kind         public.payment_kind not null default 'charge',
  provider     text not null check (provider ~ '^[a-z0-9_]+$'), -- 'safepay' | 'jazzcash' | 'manual' ...
  method       public.payment_method,
  provider_ref text,             -- gateway transaction / order id
  amount_pkr   integer not null check (amount_pkr > 0),
  status       public.payment_status not null default 'initiated',
  raw          jsonb not null default '{}'::jsonb, -- last gateway payload, for debugging/disputes
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (provider, provider_ref)
);

create index payments_booking_idx on public.payments (booking_id);

-- Videos live in the private `deliveries` bucket; this row points at them.
-- Re-deliveries keep history; exactly one row per booking is current.
create table public.deliveries (
  id               uuid primary key default gen_random_uuid(),
  booking_id       uuid not null references public.bookings (id) on delete cascade,
  storage_path     text not null unique, -- deliveries/<booking_id>/<uuid>.mp4
  thumbnail_path   text,
  mime_type        text,
  size_bytes       bigint check (size_bytes > 0),
  duration_seconds integer check (duration_seconds > 0),
  is_current       boolean not null default true,
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now()
);

create unique index deliveries_one_current_idx on public.deliveries (booking_id) where is_current;

create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  booking_id   uuid not null unique references public.bookings (id) on delete cascade,
  customer_id  uuid not null references public.profiles (id) on delete cascade,
  talent_id    uuid not null references public.talents (id) on delete cascade,
  rating       smallint not null check (rating between 1 and 5),
  body         text check (char_length(body) <= 1000),
  is_published boolean not null default true, -- admin moderation switch
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index reviews_talent_idx on public.reviews (talent_id, created_at desc) where is_published;

-- Payout batches paid to talent (manual bank/wallet transfer at launch).
create table public.payouts (
  id           uuid primary key default gen_random_uuid(),
  talent_id    uuid not null references public.talents (id) on delete restrict,
  amount_pkr   integer not null check (amount_pkr > 0),
  status       public.payout_status not null default 'pending',
  method       public.payment_method,
  destination  text,          -- masked account / wallet number for display only
  reference    text,          -- bank / wallet transaction id
  period_start date,
  period_end   date,
  notes        text,
  paid_at      timestamptz,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index payouts_talent_idx on public.payouts (talent_id, created_at desc);

-- Talent balance ledger. Signed amounts: earnings positive, payouts/reversals
-- negative. Balance = sum(amount_pkr). Never update rows; add an adjustment.
create table public.ledger_entries (
  id          bigint generated always as identity primary key,
  talent_id   uuid not null references public.talents (id) on delete restrict,
  booking_id  uuid references public.bookings (id) on delete restrict,
  payout_id   uuid references public.payouts (id) on delete restrict,
  entry_type  public.ledger_entry_type not null,
  amount_pkr  integer not null check (amount_pkr <> 0),
  description text,
  created_at  timestamptz not null default now(),
  constraint ledger_sign_chk check (
    (entry_type = 'earning' and amount_pkr > 0)
    or (entry_type in ('payout', 'reversal') and amount_pkr < 0)
    or entry_type = 'adjustment'
  )
);

create index ledger_entries_talent_idx on public.ledger_entries (talent_id, created_at desc);
-- At most one earning and one reversal per booking (makes the trigger idempotent).
create unique index ledger_entries_booking_once_idx on public.ledger_entries (booking_id, entry_type)
  where entry_type in ('earning', 'reversal');

create table public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  booking_id  uuid references public.bookings (id) on delete set null,
  subject     text not null,
  body        text not null,
  status      public.ticket_status not null default 'open',
  priority    public.ticket_priority not null default 'normal',
  assigned_to uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index support_tickets_user_idx on public.support_tickets (user_id, created_at desc);
create index support_tickets_queue_idx on public.support_tickets (status, priority, created_at)
  where status in ('open', 'pending');

-- Singleton row (id is always true). Read by checkout to compute commission.
create table public.platform_settings (
  id                   boolean primary key default true check (id),
  platform_fee_pct     numeric(5, 2) not null default 20 check (platform_fee_pct between 0 and 100),
  currency             text not null default 'PKR' check (currency = 'PKR'),
  auto_complete_hours  integer not null default 72 check (auto_complete_hours > 0), -- delivered -> completed
  dispute_window_hours integer not null default 72 check (dispute_window_hours > 0),
  updated_at           timestamptz not null default now()
);

-- Ensure the row exists in every environment (seed.sql only runs locally).
insert into public.platform_settings (id) values (true) on conflict (id) do nothing;

create table public.favorites (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  talent_id  uuid not null references public.talents (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, talent_id)
);

create index favorites_talent_idx on public.favorites (talent_id);

-- =============================================================================
-- Triggers
-- =============================================================================

-- updated_at
create trigger set_updated_at before update on public.profiles          for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.talents           for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.categories        for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.services          for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.bookings          for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.payments          for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.reviews           for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.payouts           for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.support_tickets   for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.platform_settings for each row execute function public.set_updated_at();

-- New auth user -> profile. Role is always 'customer'; never trust client metadata for role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, phone, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.phone,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Privileged-column guards ----------------------------------------------------

create or replace function public.profiles_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and not public.is_privileged() then
    raise exception 'Only admins can change roles' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.profiles_guard();

create or replace function public.talents_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Applicants start as draft (or submit straight to review); admin-only fields reset.
    if new.status not in ('draft', 'pending_review') then
      new.status := 'draft';
    end if;
    new.is_verified := false;
    new.is_featured := false;
    new.is_demo := false;
    new.platform_fee_pct_override := null;
    new.rating_avg := 0;
    new.rating_count := 0;
    return new;
  end if;

  if new.user_id is distinct from old.user_id
     or new.is_verified is distinct from old.is_verified
     or new.is_featured is distinct from old.is_featured
     or new.is_demo is distinct from old.is_demo
     or new.platform_fee_pct_override is distinct from old.platform_fee_pct_override
     or new.rating_avg is distinct from old.rating_avg
     or new.rating_count is distinct from old.rating_count then
    raise exception 'Field is managed by HEYLO admins' using errcode = '42501';
  end if;

  -- Talent may only submit a draft for review.
  if new.status is distinct from old.status
     and not (old.status = 'draft' and new.status = 'pending_review') then
    raise exception 'Talent status is managed by HEYLO admins' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger talents_guard before insert or update on public.talents
  for each row execute function public.talents_guard();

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
       or new.talent_id is distinct from old.talent_id) then
    raise exception 'Field is managed by HEYLO admins' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger reviews_guard before update on public.reviews
  for each row execute function public.reviews_guard();

-- Rating aggregate ------------------------------------------------------------

-- Security definer so it can update talents regardless of who wrote the review.
create or replace function public.refresh_talent_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tid uuid;
begin
  if tg_op = 'DELETE' then
    tid := old.talent_id;
  else
    tid := new.talent_id;
  end if;

  update public.talents t
     set rating_count = s.cnt,
         rating_avg   = s.avg_rating
    from (
      select count(*)::integer as cnt,
             coalesce(round(avg(r.rating)::numeric, 2), 0) as avg_rating
        from public.reviews r
       where r.talent_id = tid and r.is_published
    ) s
   where t.id = tid;

  return null;
end;
$$;

create trigger reviews_refresh_rating
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_talent_rating();

-- Booking state machine -------------------------------------------------------

create or replace function public.bookings_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if not exists (
      select 1 from public.booking_transitions t
       where t.from_status = old.status and t.to_status = new.status
    ) then
      raise exception 'Invalid booking transition: % -> %', old.status, new.status
        using errcode = '23514';
    end if;

    case new.status
      when 'paid' then
        new.paid_at := coalesce(new.paid_at, now());
        new.due_at  := coalesce(new.due_at, new.paid_at + make_interval(mins => new.delivery_minutes));
      when 'accepted' then
        new.accepted_at := coalesce(new.accepted_at, now());
      when 'delivered' then
        new.delivered_at := coalesce(new.delivered_at, now());
      when 'completed' then
        new.completed_at := coalesce(new.completed_at, now());
      when 'declined', 'expired', 'cancelled', 'refunded' then
        new.closed_at := coalesce(new.closed_at, now());
      else
        null;
    end case;
  end if;
  return new;
end;
$$;

create trigger bookings_before_update before update on public.bookings
  for each row execute function public.bookings_before_update();

-- Audit + ledger side effects. Security definer so these inserts succeed
-- whichever trusted role performed the update.
create or replace function public.bookings_after_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.booking_events (booking_id, actor_id, type, to_status)
    values (new.id, auth.uid(), 'created', new.status);
    return null;
  end if;

  if new.status is distinct from old.status then
    insert into public.booking_events (booking_id, actor_id, type, from_status, to_status)
    values (new.id, auth.uid(), 'status_changed', old.status, new.status);

    -- Commission is only earned on completed bookings: post talent earning now.
    if new.status = 'completed' and new.talent_earnings_pkr > 0 then
      insert into public.ledger_entries (talent_id, booking_id, entry_type, amount_pkr, description)
      values (new.talent_id, new.id, 'earning', new.talent_earnings_pkr, 'Booking ' || new.ref_code)
      on conflict do nothing;
    end if;
  end if;

  return null;
end;
$$;

create trigger bookings_after_write after insert or update on public.bookings
  for each row execute function public.bookings_after_write();

-- =============================================================================
-- Row Level Security
-- Every table has RLS on. No policy = no access for anon/authenticated.
-- service_role bypasses RLS (server-only key).
-- `(select auth.uid())` is wrapped so Postgres evaluates it once per query.
-- =============================================================================

alter table public.profiles            enable row level security;
alter table public.talents             enable row level security;
alter table public.categories          enable row level security;
alter table public.talent_categories   enable row level security;
alter table public.occasions           enable row level security;
alter table public.services            enable row level security;
alter table public.bookings            enable row level security;
alter table public.booking_transitions enable row level security;
alter table public.booking_events      enable row level security;
alter table public.payments            enable row level security;
alter table public.deliveries          enable row level security;
alter table public.reviews             enable row level security;
alter table public.payouts             enable row level security;
alter table public.ledger_entries      enable row level security;
alter table public.support_tickets     enable row level security;
alter table public.platform_settings   enable row level security;
alter table public.favorites           enable row level security;

-- Admins: full access everywhere (admin dashboard uses the user's session client).
create policy "admin all" on public.profiles            for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.talents             for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.categories          for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.talent_categories   for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.occasions           for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.services            for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.bookings            for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.booking_transitions for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.booking_events      for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.payments            for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.deliveries          for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.reviews             for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.payouts             for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.ledger_entries      for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.support_tickets     for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.platform_settings   for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin all" on public.favorites           for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- profiles: own row only (public talent info lives in `talents`).
create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "update own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- talents: public sees approved; owner sees/edits own; anyone signed in may apply.
create policy "public read approved talents" on public.talents
  for select to anon, authenticated using (status = 'approved');
create policy "owner read talent" on public.talents
  for select to authenticated using (user_id = (select auth.uid()));
create policy "apply as talent" on public.talents
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "owner update talent" on public.talents
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- categories / occasions / transitions / settings: public reference data.
create policy "public read active categories" on public.categories
  for select to anon, authenticated using (active);
create policy "public read active occasions" on public.occasions
  for select to anon, authenticated using (active);
create policy "public read transitions" on public.booking_transitions
  for select to anon, authenticated using (true);
create policy "public read settings" on public.platform_settings
  for select to anon, authenticated using (true);

-- talent_categories: visible when the talent is visible (talents RLS applies in the subquery).
create policy "read talent categories" on public.talent_categories
  for select to anon, authenticated
  using (exists (select 1 from public.talents t where t.id = talent_id));
create policy "owner manage talent categories" on public.talent_categories
  for all to authenticated
  using (talent_id = (select public.current_talent_id()))
  with check (talent_id = (select public.current_talent_id()));

-- services: public sees active services of approved talent; owner manages own.
create policy "public read services" on public.services
  for select to anon, authenticated
  using (
    active and exists (
      select 1 from public.talents t where t.id = talent_id and t.status = 'approved'
    )
  );
create policy "owner manage services" on public.services
  for all to authenticated
  using (talent_id = (select public.current_talent_id()))
  with check (talent_id = (select public.current_talent_id()));

-- bookings: participants can read. Writes happen server-side (service role).
create policy "customer read own bookings" on public.bookings
  for select to authenticated using (customer_id = (select auth.uid()));
create policy "talent read own bookings" on public.bookings
  for select to authenticated using (talent_id = (select public.current_talent_id()));

-- booking_events: participants see non-internal events (bookings RLS applies in the subquery).
create policy "participants read events" on public.booking_events
  for select to authenticated
  using (not is_internal and exists (select 1 from public.bookings b where b.id = booking_id));

-- payments: the paying customer only (talent sees earnings via ledger, not gateway data).
create policy "customer read own payments" on public.payments
  for select to authenticated
  using (exists (
    select 1 from public.bookings b
     where b.id = booking_id and b.customer_id = (select auth.uid())
  ));

-- deliveries: participants. The video itself is served via signed URL.
create policy "participants read deliveries" on public.deliveries
  for select to authenticated
  using (exists (select 1 from public.bookings b where b.id = booking_id));

-- reviews: published are public; author and reviewed talent see their own.
create policy "public read published reviews" on public.reviews
  for select to anon, authenticated using (is_published);
create policy "author read reviews" on public.reviews
  for select to authenticated using (customer_id = (select auth.uid()));
create policy "talent read own reviews" on public.reviews
  for select to authenticated using (talent_id = (select public.current_talent_id()));
create policy "customer reviews completed booking" on public.reviews
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and exists (
      select 1 from public.bookings b
       where b.id = booking_id
         and b.customer_id = (select auth.uid())
         and b.talent_id = reviews.talent_id
         and b.status = 'completed'
    )
  );
create policy "author update review" on public.reviews
  for update to authenticated
  using (customer_id = (select auth.uid())) with check (customer_id = (select auth.uid()));
create policy "author delete review" on public.reviews
  for delete to authenticated using (customer_id = (select auth.uid()));

-- payouts / ledger: talent reads own.
create policy "talent read own payouts" on public.payouts
  for select to authenticated using (talent_id = (select public.current_talent_id()));
create policy "talent read own ledger" on public.ledger_entries
  for select to authenticated using (talent_id = (select public.current_talent_id()));

-- support_tickets: users open and read their own; status/assignment are admin-only.
create policy "read own tickets" on public.support_tickets
  for select to authenticated using (user_id = (select auth.uid()));
create policy "open ticket" on public.support_tickets
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'open'
    and assigned_to is null
    and (booking_id is null or exists (select 1 from public.bookings b where b.id = booking_id))
  );

-- favorites: own rows.
create policy "manage own favorites" on public.favorites
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- =============================================================================
-- Storage
--   avatars    public  - profile/talent images. Path: <auth.uid()>/<file>
--   samples    public  - talent sample videos.  Path: <talent_id>/<file>
--   deliveries private - customer videos. No client policies at all: the server
--                        issues signed upload URLs (talent) and short-lived
--                        signed playback URLs (customer) with the service role.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars',    'avatars',    true,  5242880,   array['image/jpeg', 'image/png', 'image/webp']),
  ('samples',    'samples',    true,  104857600, array['video/mp4', 'video/quicktime', 'video/webm', 'image/jpeg', 'image/png', 'image/webp']),
  ('deliveries', 'deliveries', false, 524288000, array['video/mp4', 'video/quicktime', 'video/webm', 'audio/mpeg', 'audio/mp4', 'audio/webm', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Public buckets serve files by URL without a select policy; these cover uploads.
create policy "avatars: owner write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: owner update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "samples: talent write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'samples' and (storage.foldername(name))[1] = (select public.current_talent_id())::text);
create policy "samples: talent update" on storage.objects
  for update to authenticated
  using (bucket_id = 'samples' and (storage.foldername(name))[1] = (select public.current_talent_id())::text);
create policy "samples: talent delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'samples' and (storage.foldername(name))[1] = (select public.current_talent_id())::text);

create policy "storage: admin all" on storage.objects
  for all to authenticated
  using (bucket_id in ('avatars', 'samples', 'deliveries') and public.is_admin())
  with check (bucket_id in ('avatars', 'samples', 'deliveries') and public.is_admin());
