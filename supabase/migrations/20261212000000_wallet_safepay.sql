-- Customer wallet funded through Safepay, plus customer-facing fees.
--
-- Money flow
--   1. Top-up: the customer asks for Rs X of credit. They pay Rs X + top-up fee on Safepay's
--      hosted checkout (the fee covers Safepay's MDR). Once Safepay confirms the payment
--      (webhook, or the return page re-checking the tracker), the wallet is credited Rs X.
--   2. Order: customer_create_booking() debits subtotal + service fee from the wallet in the
--      same transaction that creates the booking. Not enough balance -> 'insufficient_funds',
--      and no booking is created.
--   3. Refund: when a wallet-paid booking is declined / expired / cancelled / refunded, the
--      subtotal goes back to the wallet. The service fee is kept.
--   Creator commission (platform_fee_pkr) is unchanged: it still comes out of the subtotal
--   and the creator's earning is posted to ledger_entries on completion.
--
-- Wallet balance is non-withdrawable platform credit: no cash-out, no transfers.
--
-- test_payments_enabled now only affects top-ups: they are credited instantly with
-- provider = 'test' and no gateway call. Orders always pay from the wallet.

-- 1. Settings -----------------------------------------------------------------------
alter table public.platform_settings
  add column if not exists service_fee_pct     numeric(5, 2) not null default 0  check (service_fee_pct between 0 and 50),
  add column if not exists topup_fee_pct       numeric(5, 2) not null default 2.9 check (topup_fee_pct between 0 and 20),
  add column if not exists topup_fee_fixed_pkr integer not null default 30 check (topup_fee_fixed_pkr between 0 and 1000),
  add column if not exists min_topup_pkr       integer not null default 500 check (min_topup_pkr >= 1),
  add column if not exists max_topup_pkr       integer not null default 100000 check (max_topup_pkr >= 1);

comment on column public.platform_settings.service_fee_pct is
  'Customer service fee, % of the order subtotal (after discount), added on top of the order total.';
comment on column public.platform_settings.topup_fee_pct is
  'Processing fee % charged on top of a wallet top-up to cover the gateway (Safepay) fee.';
comment on column public.platform_settings.topup_fee_fixed_pkr is
  'Fixed processing fee (PKR) per wallet top-up, charged on top.';
comment on column public.platform_settings.test_payments_enabled is
  'When true, wallet top-ups are credited instantly without Safepay (provider = test). Turn off at launch.';

-- 2. Tables ------------------------------------------------------------------------
create type public.wallet_txn_type as enum ('topup', 'order_charge', 'order_refund', 'adjustment');
create type public.topup_status as enum ('initiated', 'succeeded', 'failed', 'expired');

create table public.wallets (
  customer_id uuid primary key references public.profiles (id) on delete restrict,
  balance_pkr bigint not null default 0 check (balance_pkr >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.wallet_topups (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.profiles (id) on delete restrict,
  credit_pkr   integer not null check (credit_pkr > 0),  -- what lands in the wallet
  fee_pkr      integer not null check (fee_pkr >= 0),    -- processing fee on top
  charged_pkr  integer not null,                         -- what the gateway charges
  provider     text not null check (provider ~ '^[a-z0-9_]+$'),
  tracker      text unique,                              -- Safepay tracker token (track_...)
  status       public.topup_status not null default 'initiated',
  raw          jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  completed_at timestamptz,
  constraint wallet_topups_total_chk check (charged_pkr = credit_pkr + fee_pkr)
);

create index wallet_topups_customer_idx on public.wallet_topups (customer_id, created_at desc);
create index wallet_topups_open_idx on public.wallet_topups (created_at) where status = 'initiated';

-- Append-only ledger. balance = sum(amount_pkr) = wallets.balance_pkr.
create table public.wallet_transactions (
  id            bigint generated always as identity primary key,
  customer_id   uuid not null references public.profiles (id) on delete restrict,
  type          public.wallet_txn_type not null,
  amount_pkr    integer not null check (amount_pkr <> 0),
  balance_after bigint not null check (balance_after >= 0),
  booking_id    uuid references public.bookings (id) on delete restrict,
  topup_id      uuid references public.wallet_topups (id) on delete restrict,
  note          text,
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  constraint wallet_txn_sign_chk check (
    (type in ('topup', 'order_refund') and amount_pkr > 0)
    or (type = 'order_charge' and amount_pkr < 0)
    or type = 'adjustment'
  ),
  constraint wallet_txn_ref_chk check (
    (type = 'topup' and topup_id is not null)
    or (type in ('order_charge', 'order_refund') and booking_id is not null)
    or type = 'adjustment'
  )
);

create index wallet_transactions_customer_idx on public.wallet_transactions (customer_id, created_at desc);
-- At most one charge and one refund per booking, and one credit per top-up: makes every
-- money movement idempotent even if a webhook or trigger fires twice.
create unique index wallet_transactions_booking_once_idx on public.wallet_transactions (booking_id, type)
  where type in ('order_charge', 'order_refund');
create unique index wallet_transactions_topup_once_idx on public.wallet_transactions (topup_id)
  where type = 'topup';

-- Raw gateway webhooks, for dedupe and audit. Written by the webhook route (service role).
create table public.payment_webhook_events (
  id           bigint generated always as identity primary key,
  provider     text not null,
  event_token  text not null,
  type         text not null,
  tracker      text,
  raw          jsonb not null,
  error        text,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_token)
);

create trigger wallets_set_updated_at before update on public.wallets
  for each row execute function public.set_updated_at();

-- 3. RLS ---------------------------------------------------------------------------
-- Customers read their own rows. Nobody writes directly: every change goes through the
-- security-definer functions below so the balance and the ledger never drift apart.
alter table public.wallets                enable row level security;
alter table public.wallet_topups          enable row level security;
alter table public.wallet_transactions    enable row level security;
alter table public.payment_webhook_events enable row level security;

create policy "admin read" on public.wallets
  for select to authenticated using ((select public.is_admin()));
create policy "owner read wallet" on public.wallets
  for select to authenticated using (customer_id = (select auth.uid()));

create policy "admin read" on public.wallet_topups
  for select to authenticated using ((select public.is_admin()));
create policy "owner read topups" on public.wallet_topups
  for select to authenticated using (customer_id = (select auth.uid()));

create policy "admin read" on public.wallet_transactions
  for select to authenticated using ((select public.is_admin()));
create policy "owner read wallet transactions" on public.wallet_transactions
  for select to authenticated using (customer_id = (select auth.uid()));

create policy "admin read" on public.payment_webhook_events
  for select to authenticated using ((select public.is_admin()));

-- 4. Core helper: post one wallet movement -------------------------------------------
-- Locks the wallet row (creating it on first use), applies the amount and appends the
-- ledger row. Raises 'insufficient_funds' if the balance would go negative.
create or replace function public.wallet_post(
  p_customer uuid,
  p_type     public.wallet_txn_type,
  p_amount   integer,
  p_booking  uuid default null,
  p_topup    uuid default null,
  p_note     text default null,
  p_actor    uuid default null
)
returns public.wallet_transactions
language plpgsql
security definer
set search_path = ''
as $$
declare
  w   public.wallets;
  txn public.wallet_transactions;
begin
  insert into public.wallets (customer_id) values (p_customer) on conflict (customer_id) do nothing;
  select * into w from public.wallets where customer_id = p_customer for update;

  if w.balance_pkr + p_amount < 0 then
    raise exception 'insufficient_funds'
      using errcode = 'P0001',
            detail = json_build_object('balance', w.balance_pkr, 'shortfall', -(w.balance_pkr + p_amount))::text;
  end if;

  update public.wallets set balance_pkr = balance_pkr + p_amount where customer_id = p_customer
  returning * into w;

  insert into public.wallet_transactions (customer_id, type, amount_pkr, balance_after, booking_id, topup_id, note, created_by)
  values (p_customer, p_type, p_amount, w.balance_pkr, p_booking, p_topup, p_note, p_actor)
  returning * into txn;

  return txn;
end;
$$;

revoke all on function public.wallet_post(uuid, public.wallet_txn_type, integer, uuid, uuid, text, uuid)
  from public, anon, authenticated;

-- 5. Top-ups -----------------------------------------------------------------------
-- Customer starts a top-up. Returns the amounts to charge. In test mode the wallet is
-- credited straight away and no gateway is involved.
create or replace function public.customer_start_topup(p_credit_pkr integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid      uuid := (select auth.uid());
  settings public.platform_settings;
  charged  integer;
  t        public.wallet_topups;
  is_test  boolean;
begin
  if uid is null then
    raise exception 'Please sign in to add money' using errcode = '42501';
  end if;

  select * into settings from public.platform_settings where id;
  if p_credit_pkr is null or p_credit_pkr < settings.min_topup_pkr then
    raise exception 'The minimum top-up is PKR %', settings.min_topup_pkr using errcode = '22023';
  end if;
  if p_credit_pkr > settings.max_topup_pkr then
    raise exception 'The maximum top-up is PKR %', settings.max_topup_pkr using errcode = '22023';
  end if;

  -- Gross up so that after the gateway takes pct + fixed, the platform still nets the credit.
  charged := ceil((p_credit_pkr + settings.topup_fee_fixed_pkr) / (1 - settings.topup_fee_pct / 100.0));
  is_test := coalesce(settings.test_payments_enabled, false);

  insert into public.wallet_topups (customer_id, credit_pkr, fee_pkr, charged_pkr, provider)
  values (uid, p_credit_pkr, charged - p_credit_pkr, charged, case when is_test then 'test' else 'safepay' end)
  returning * into t;

  if is_test then
    update public.wallet_topups
       set status = 'succeeded', tracker = 'test-' || t.id, completed_at = now()
     where id = t.id;
    perform public.wallet_post(uid, 'topup', t.credit_pkr, null, t.id, 'Top-up (test mode)', uid);
  end if;

  return jsonb_build_object(
    'id', t.id,
    'credit_pkr', t.credit_pkr,
    'fee_pkr', t.fee_pkr,
    'charged_pkr', t.charged_pkr,
    'status', case when is_test then 'succeeded' else 'initiated' end
  );
end;
$$;

revoke all on function public.customer_start_topup(integer) from public, anon;
grant execute on function public.customer_start_topup(integer) to authenticated;

-- Server links the gateway tracker to the top-up once the checkout session exists.
create or replace function public.topup_attach_tracker(p_topup_id uuid, p_tracker text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.wallet_topups
     set tracker = p_tracker
   where id = p_topup_id and status = 'initiated' and tracker is null;
  if not found then
    raise exception 'Top-up % is not open', p_topup_id using errcode = 'P0002';
  end if;
end;
$$;

-- Credit a top-up after the gateway confirmed it. Idempotent: a second call (webhook retry,
-- or webhook + return page) is a no-op. p_amount_paisa is checked when the caller has it.
create or replace function public.wallet_credit_topup(p_tracker text, p_amount_paisa bigint, p_raw jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.wallet_topups;
begin
  select * into t from public.wallet_topups where tracker = p_tracker for update;
  if not found then
    raise exception 'Unknown top-up tracker %', p_tracker using errcode = 'P0002';
  end if;

  if t.status = 'succeeded' then
    return jsonb_build_object('id', t.id, 'status', 'succeeded', 'already', true);
  end if;

  if p_amount_paisa is not null and p_amount_paisa <> t.charged_pkr::bigint * 100 then
    update public.wallet_topups
       set raw = coalesce(p_raw, '{}'::jsonb) || jsonb_build_object('amount_mismatch', p_amount_paisa)
     where id = t.id;
    raise exception 'Top-up % amount mismatch: got % paisa, expected %', t.id, p_amount_paisa, t.charged_pkr * 100
      using errcode = '22023';
  end if;

  -- A late success after 'expired'/'failed' still means money arrived, so credit it.
  update public.wallet_topups
     set status = 'succeeded', completed_at = now(), raw = coalesce(p_raw, raw)
   where id = t.id;
  perform public.wallet_post(t.customer_id, 'topup', t.credit_pkr, null, t.id, 'Top-up via ' || t.provider, null);

  return jsonb_build_object('id', t.id, 'status', 'succeeded', 'already', false);
end;
$$;

create or replace function public.wallet_fail_topup(p_tracker text, p_raw jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.wallet_topups
     set status = 'failed', completed_at = now(), raw = coalesce(p_raw, raw)
   where tracker = p_tracker and status = 'initiated';
end;
$$;

revoke all on function public.topup_attach_tracker(uuid, text) from public, anon, authenticated;
revoke all on function public.wallet_credit_topup(text, bigint, jsonb) from public, anon, authenticated;
revoke all on function public.wallet_fail_topup(text, jsonb) from public, anon, authenticated;
grant execute on function public.topup_attach_tracker(uuid, text) to service_role;
grant execute on function public.wallet_credit_topup(text, bigint, jsonb) to service_role;
grant execute on function public.wallet_fail_topup(text, jsonb) to service_role;

-- Admin credit/debit with a reason (goodwill credit, manual refund, correction).
create or replace function public.admin_wallet_adjust(p_customer uuid, p_amount_pkr integer, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  txn public.wallet_transactions;
begin
  if not public.is_admin() then
    raise exception 'Only admins can adjust wallets' using errcode = '42501';
  end if;
  if p_amount_pkr is null or p_amount_pkr = 0 then
    raise exception 'Enter a non-zero amount' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_note, ''))) < 3 then
    raise exception 'Add a reason for the adjustment' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_customer) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;

  txn := public.wallet_post(p_customer, 'adjustment', p_amount_pkr, null, null, btrim(p_note), (select auth.uid()));
  return jsonb_build_object('id', txn.id, 'balance_after', txn.balance_after);
end;
$$;

revoke all on function public.admin_wallet_adjust(uuid, integer, text) from public, anon;
grant execute on function public.admin_wallet_adjust(uuid, integer, text) to authenticated;

-- 6. Create a booking, paid from the wallet -------------------------------------------
create or replace function public.customer_create_booking(
  p_service_id     uuid,
  p_recipient_name text,
  p_from_name      text,
  p_occasion       text,
  p_instructions   text,
  p_is_gift        boolean default false,
  p_allow_share    boolean default false,
  p_coupon_code    text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid          uuid := (select auth.uid());
  s            public.services;
  t            public.talents;
  settings     public.platform_settings;
  coupon       public.talent_coupons;
  recipient    text := left(btrim(coalesce(p_recipient_name, '')), 80);
  sender       text := nullif(left(btrim(coalesce(p_from_name, '')), 80), '');
  brief        text := btrim(coalesce(p_instructions, ''));
  v_code       text := nullif(upper(btrim(coalesce(p_coupon_code, ''))), '');
  discount     integer := 0;
  subtotal     integer;
  service_fee  integer;
  total        integer;
  fee_pct      numeric(5, 2);
  fee_pkr      integer;
  minutes      integer;
  balance      bigint;
  new_id       uuid;
  new_ref      text;
  txn          public.wallet_transactions;
begin
  if uid is null then
    raise exception 'Please sign in to place an order' using errcode = '42501';
  end if;

  select * into s from public.services where id = p_service_id and active;
  if not found then
    raise exception 'This service is no longer available' using errcode = 'P0002';
  end if;

  select * into t from public.talents where id = s.talent_id;
  if not found then
    raise exception 'This creator is not taking orders right now' using errcode = 'P0002';
  end if;
  if t.status <> 'approved' then
    raise exception 'This creator is not taking orders right now' using errcode = '23514';
  end if;
  if not t.accepting_requests or (t.away_until is not null and t.away_until > now()) then
    raise exception 'This creator is not taking new requests right now' using errcode = '23514';
  end if;
  if t.user_id = uid then
    raise exception 'You cannot book yourself' using errcode = '23514';
  end if;

  if char_length(recipient) < 1 then
    raise exception 'Tell us who the video is for' using errcode = '22023';
  end if;
  if char_length(brief) < 10 or char_length(brief) > 2000 then
    raise exception 'Instructions must be between 10 and 2000 characters' using errcode = '22023';
  end if;
  if not exists (select 1 from public.occasions o where o.slug = p_occasion and o.active) then
    raise exception 'Pick a valid occasion' using errcode = '22023';
  end if;

  -- Coupon: creator-specific, active, not expired, uses left. Lock it so two
  -- concurrent orders can't both take the last use.
  if v_code is not null then
    select * into coupon
      from public.talent_coupons c
     where c.talent_id = t.id
       and c.code = v_code
       and c.active
       and (c.expires_at is null or c.expires_at > now())
       and (c.max_uses is null or c.used_count < c.max_uses)
       for update;
    if not found then
      raise exception 'That promo code is not valid for this creator' using errcode = '22023';
    end if;
    discount := round(s.price_pkr * coupon.discount_pct / 100.0);
    update public.talent_coupons set used_count = used_count + 1 where id = coupon.id;
  end if;

  select * into settings from public.platform_settings where id;

  subtotal    := greatest(0, s.price_pkr - discount);
  service_fee := round(subtotal * coalesce(settings.service_fee_pct, 0) / 100.0);
  total       := subtotal + service_fee;
  fee_pct     := coalesce(t.platform_fee_pct_override, settings.platform_fee_pct, 20);
  fee_pkr     := least(subtotal, round(subtotal * fee_pct / 100.0));
  minutes     := coalesce(s.delivery_minutes, s.delivery_hours * 60);

  -- Check funds before creating anything. Raising rolls back the coupon use too.
  if total > 0 then
    insert into public.wallets (customer_id) values (uid) on conflict (customer_id) do nothing;
    select balance_pkr into balance from public.wallets where customer_id = uid for update;
    if balance < total then
      raise exception 'insufficient_funds'
        using errcode = 'P0001',
              detail = json_build_object('balance', balance, 'total', total, 'shortfall', total - balance)::text;
    end if;
  end if;

  insert into public.bookings (
    customer_id, talent_id, service_id, service_kind, service_title, is_urgent, delivery_minutes,
    recipient_name, from_name, occasion, instructions, is_gift, allow_public_share,
    subtotal_pkr, customer_fee_pkr, total_pkr, platform_fee_pct, platform_fee_pkr
  ) values (
    uid, t.id, s.id, s.kind, s.title, s.is_urgent, minutes,
    recipient, sender, p_occasion, brief, coalesce(p_is_gift, false), coalesce(p_allow_share, false),
    subtotal, service_fee, total, fee_pct, fee_pkr
  )
  returning id, ref_code into new_id, new_ref;

  if v_code is not null then
    insert into public.booking_events (booking_id, actor_id, type, data)
    values (new_id, uid, 'note', jsonb_build_object(
      'note', 'Promo code ' || v_code || ' applied (' || coupon.discount_pct || '% off, PKR ' || discount || ')',
      'coupon_code', v_code,
      'discount_pkr', discount
    ));
  end if;

  if total > 0 then
    txn := public.wallet_post(uid, 'order_charge', -total, new_id, null, 'Order ' || new_ref, uid);
    insert into public.payments (booking_id, kind, provider, provider_ref, amount_pkr, status)
    values (new_id, 'charge', 'wallet', 'txn-' || txn.id, total, 'succeeded');
  end if;

  update public.bookings set status = 'paid' where id = new_id;

  return jsonb_build_object(
    'id', new_id,
    'ref_code', new_ref,
    'total_pkr', total,
    'service_fee_pkr', service_fee,
    'status', 'paid',
    'balance_pkr', case when total > 0 then txn.balance_after else balance end
  );
end;
$$;

revoke all on function public.customer_create_booking(uuid, text, text, text, text, boolean, boolean, text) from public, anon;
grant execute on function public.customer_create_booking(uuid, text, text, text, text, boolean, boolean, text) to authenticated;

-- 7. Refund to wallet on close -------------------------------------------------------
-- Same as before, plus: a wallet-paid booking that closes without delivery gets its
-- subtotal back in the wallet (service fee kept). The status stays as it is
-- (declined / expired / cancelled) so the customer still sees why it closed.
create or replace function public.bookings_after_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  charged integer;
  refund  integer;
  txn     public.wallet_transactions;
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

    if new.status in ('declined', 'expired', 'cancelled', 'refunded') then
      select -w.amount_pkr into charged
        from public.wallet_transactions w
       where w.booking_id = new.id and w.type = 'order_charge';

      if charged is not null and not exists (
        select 1 from public.wallet_transactions w
         where w.booking_id = new.id and w.type = 'order_refund'
      ) then
        refund := least(new.subtotal_pkr, charged);
        if refund > 0 then
          txn := public.wallet_post(new.customer_id, 'order_refund', refund, new.id, null,
                                    'Refund for order ' || new.ref_code, auth.uid());
          insert into public.payments (booking_id, kind, provider, provider_ref, amount_pkr, status)
          values (new.id, 'refund', 'wallet', 'txn-' || txn.id, refund, 'succeeded')
          on conflict do nothing;
        end if;
      end if;
    end if;
  end if;

  return null;
end;
$$;

-- 8. Housekeeping: also expire abandoned top-ups ---------------------------------------
create or replace function public.run_booking_housekeeping()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  hours        integer;
  n_unpaid     integer;
  n_overdue    integer;
  n_completed  integer;
  n_topups     integer;
begin
  select coalesce(auto_complete_hours, 72) into hours from public.platform_settings where id;
  hours := coalesce(hours, 72);

  update public.bookings set status = 'expired'
   where status = 'pending_payment' and created_at < now() - interval '1 hour';
  get diagnostics n_unpaid = row_count;

  update public.bookings set status = 'expired'
   where status in ('paid', 'accepted', 'in_progress') and due_at is not null and due_at < now();
  get diagnostics n_overdue = row_count;

  update public.bookings set status = 'completed'
   where status = 'delivered' and delivered_at < now() - make_interval(hours => hours);
  get diagnostics n_completed = row_count;

  update public.wallet_topups set status = 'expired', completed_at = now()
   where status = 'initiated' and created_at < now() - interval '1 hour';
  get diagnostics n_topups = row_count;

  return jsonb_build_object(
    'expired_unpaid', n_unpaid,
    'expired_overdue', n_overdue,
    'auto_completed', n_completed,
    'expired_topups', n_topups
  );
end;
$$;

revoke all on function public.run_booking_housekeeping() from public, anon, authenticated;
