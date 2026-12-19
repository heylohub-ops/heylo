-- Direct Safepay checkout (replaces the HEYLO Wallet for paying orders).
--
-- Money flow
--   1. Customer starts an order: customer_start_booking() validates the brief, applies the
--      coupon, computes the price, and creates the booking as 'pending_payment'.
--        price      = video price - promo discount
--        HEYLO fee  = service_fee_pct + Rs 30 (Rs 50 urgent)
--        Safepay    = fee (safepay_fee_pct + safepay_fee_fixed_pkr) plus tax on that fee,
--                     grossed up so the platform keeps price + HEYLO fee.
--        total      = what the customer is charged on Safepay.
--   2. The app opens a Safepay checkout for exactly total_pkr and stores the tracker on the
--      payment row (booking_attach_tracker). Safepay confirms via webhook or the return page:
--      booking_payment_succeeded() marks the booking paid and uses up the coupon.
--   3. When a paid booking closes without delivery (declined / expired / cancelled / refunded),
--      bookings_after_write() queues a refund: the customer gets back total - Safepay's
--      kept fee and tax. The HEYLO fee is returned too. The server sends the refund through
--      the Safepay Refund API and marks the payment row succeeded or failed.
--   Legacy wallet bookings keep working: their refund (subtotal back to wallet) stays as-is.
--   The wallet top-up and wallet-booking functions are disabled for new use.

-- 1. Settings -----------------------------------------------------------------------
alter table public.platform_settings
  add column if not exists safepay_fee_pct        numeric(5, 2) not null default 2.9 check (safepay_fee_pct between 0 and 20),
  add column if not exists safepay_fee_fixed_pkr  integer not null default 30 check (safepay_fee_fixed_pkr between 0 and 1000),
  add column if not exists safepay_fee_tax_pct    numeric(5, 2) not null default 16 check (safepay_fee_tax_pct between 0 and 50);

comment on column public.platform_settings.safepay_fee_pct is
  'Safepay charge % on each order payment, added on top of the customer price.';
comment on column public.platform_settings.safepay_fee_fixed_pkr is
  'Safepay fixed charge (PKR) per order payment, added on top of the customer price.';
comment on column public.platform_settings.safepay_fee_tax_pct is
  'Tax % Safepay adds on its fee (depends on the merchant province; Punjab 16).';
comment on column public.platform_settings.test_payments_enabled is
  'When true, orders are marked paid without a real Safepay charge. Turn off at launch.';

-- 2. Booking columns ------------------------------------------------------------------
alter table public.bookings
  add column if not exists safepay_fee_pkr integer not null default 0 check (safepay_fee_pkr >= 0),
  add column if not exists discount_pkr    integer not null default 0 check (discount_pkr >= 0),
  add column if not exists coupon_code     text;

comment on column public.bookings.safepay_fee_pkr is
  'Safepay fee + tax on that fee, charged to the customer on top of the HEYLO fee.';
comment on column public.bookings.customer_fee_pkr is
  'HEYLO service fee (Rs 30 standard / Rs 50 urgent). Returned to the customer on a refund.';

alter table public.bookings drop constraint if exists bookings_total_chk;
alter table public.bookings
  add constraint bookings_total_chk check (total_pkr = subtotal_pkr + customer_fee_pkr + safepay_fee_pkr);

-- 3. Pricing helpers (mirrored in src/lib/pricing.ts) -----------------------------------
-- What Safepay keeps from a charge of p_amount: fee + tax on the fee, in whole PKR.
create or replace function public.safepay_kept_fee(p_amount integer)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  v_pct   numeric;
  v_fixed integer;
  v_tax   numeric;
  v_fee   integer;
begin
  if coalesce(p_amount, 0) <= 0 then
    return 0;
  end if;
  select coalesce(safepay_fee_pct, 2.9),
         coalesce(safepay_fee_fixed_pkr, 30),
         coalesce(safepay_fee_tax_pct, 16)
    into v_pct, v_fixed, v_tax
    from public.platform_settings where id;
  v_pct := coalesce(v_pct, 2.9);
  v_fixed := coalesce(v_fixed, 30);
  v_tax := coalesce(v_tax, 16);
  v_fee := round(p_amount * v_pct / 100.0 + v_fixed);
  return v_fee + round(v_fee * v_tax / 100.0);
end;
$$;
revoke all on function public.safepay_kept_fee(integer) from public, anon, authenticated;

-- Total to charge the customer so the platform keeps p_base after Safepay takes its fee+tax.
create or replace function public.safepay_charge_total(p_base integer)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  v_pct   numeric;
  v_fixed integer;
  v_tax   numeric;
  v_mult  numeric;
  v_total integer;
begin
  if coalesce(p_base, 0) <= 0 then
    return 0;
  end if;
  select coalesce(safepay_fee_pct, 2.9),
         coalesce(safepay_fee_fixed_pkr, 30),
         coalesce(safepay_fee_tax_pct, 16)
    into v_pct, v_fixed, v_tax
    from public.platform_settings where id;
  v_pct := coalesce(v_pct, 2.9);
  v_fixed := coalesce(v_fixed, 30);
  v_tax := coalesce(v_tax, 16);
  v_mult := 1 + v_tax / 100.0;
  v_total := ceil((p_base + v_fixed * v_mult) / (1 - (v_pct / 100.0) * v_mult));
  -- Guard against rounding: after Safepay keeps its fee and tax, p_base must remain.
  while v_total - public.safepay_kept_fee(v_total) < p_base loop
    v_total := v_total + 1;
  end loop;
  return v_total;
end;
$$;
revoke all on function public.safepay_charge_total(integer) from public, anon, authenticated;

-- 4. Start a booking (pending payment) -------------------------------------------------
create or replace function public.customer_start_booking(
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
  uid         uuid := (select auth.uid());
  s           public.services;
  t           public.talents;
  settings    public.platform_settings;
  coupon      public.talent_coupons;
  recipient   text := left(btrim(coalesce(p_recipient_name, '')), 80);
  sender      text := nullif(left(btrim(coalesce(p_from_name, '')), 80), '');
  brief       text := btrim(coalesce(p_instructions, ''));
  v_code      text := nullif(upper(btrim(coalesce(p_coupon_code, ''))), '');
  discount    integer := 0;
  subtotal    integer;
  service_fee integer;
  base        integer;
  charged     integer;
  sp_fee      integer;
  fee_pct     numeric(5, 2);
  fee_pkr     integer;
  minutes     integer;
  new_id      uuid;
  new_ref     text;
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

  -- Coupon is checked now and used up only when the payment succeeds.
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
  end if;

  select * into settings from public.platform_settings where id;

  subtotal    := greatest(0, s.price_pkr - discount);
  service_fee := round(subtotal * coalesce(settings.service_fee_pct, 0) / 100.0)
               + case when s.is_urgent then 50 else 30 end;
  base        := subtotal + service_fee;
  charged     := public.safepay_charge_total(base);
  sp_fee      := charged - base;
  fee_pct     := coalesce(t.platform_fee_pct_override, settings.platform_fee_pct, 20);
  fee_pkr     := least(subtotal, round(subtotal * fee_pct / 100.0));
  minutes     := coalesce(s.delivery_minutes, s.delivery_hours * 60);

  insert into public.bookings (
    customer_id, talent_id, service_id, service_kind, service_title, is_urgent, delivery_minutes,
    recipient_name, from_name, occasion, instructions, is_gift, allow_public_share,
    subtotal_pkr, customer_fee_pkr, safepay_fee_pkr, total_pkr, platform_fee_pct, platform_fee_pkr,
    discount_pkr, coupon_code
  ) values (
    uid, t.id, s.id, s.kind, s.title, s.is_urgent, minutes,
    recipient, sender, p_occasion, brief, coalesce(p_is_gift, false), coalesce(p_allow_share, false),
    subtotal, service_fee, sp_fee, charged, fee_pct, fee_pkr,
    discount, v_code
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

  -- Free order (100% promo): confirm at once, no gateway involved.
  if charged = 0 then
    update public.bookings set status = 'paid' where id = new_id;
    if v_code is not null then
      update public.talent_coupons set used_count = used_count + 1
       where talent_id = t.id and code = v_code;
    end if;
  end if;

  return jsonb_build_object(
    'id', new_id,
    'ref_code', new_ref,
    'subtotal_pkr', subtotal,
    'service_fee_pkr', service_fee,
    'safepay_fee_pkr', sp_fee,
    'total_pkr', charged,
    'status', case when charged = 0 then 'paid' else 'pending_payment' end
  );
end;
$$;

revoke all on function public.customer_start_booking(uuid, text, text, text, text, boolean, boolean, text) from public, anon;
grant execute on function public.customer_start_booking(uuid, text, text, text, text, boolean, boolean, text) to authenticated;

-- The old wallet-paid entry point and wallet top-up are no longer offered.
revoke execute on function public.customer_create_booking(uuid, text, text, text, text, boolean, boolean, text) from authenticated;
revoke execute on function public.customer_start_topup(integer) from authenticated;

-- 5. Attach the Safepay tracker to a pending booking --------------------------------
create or replace function public.booking_attach_tracker(p_booking uuid, p_tracker text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found then
    raise exception 'Unknown booking %', p_booking using errcode = 'P0002';
  end if;
  if b.status <> 'pending_payment' then
    raise exception 'Booking % is not waiting for payment', p_booking using errcode = '23514';
  end if;
  if b.total_pkr <= 0 then
    raise exception 'Booking % has nothing to pay', p_booking using errcode = '23514';
  end if;

  insert into public.payments (booking_id, kind, provider, provider_ref, amount_pkr, status)
  values (b.id, 'charge', 'safepay', p_tracker, b.total_pkr, 'pending')
  on conflict (provider, provider_ref) do nothing;
end;
$$;
revoke all on function public.booking_attach_tracker(uuid, text) from public, anon, authenticated;
grant execute on function public.booking_attach_tracker(uuid, text) to service_role;

-- 6. Payment confirmation / failure --------------------------------------------------
create or replace function public.booking_payment_succeeded(p_tracker text, p_amount_paisa bigint, p_raw jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay public.payments;
  b   public.bookings;
begin
  select * into pay
    from public.payments
   where provider = 'safepay' and kind = 'charge' and provider_ref = p_tracker
   for update;
  if not found then
    raise exception 'Unknown payment tracker %', p_tracker using errcode = 'P0002';
  end if;

  if pay.status = 'succeeded' then
    return jsonb_build_object('booking_id', pay.booking_id, 'status', 'succeeded', 'already', true);
  end if;

  if p_amount_paisa is not null and p_amount_paisa <> pay.amount_pkr::bigint * 100 then
    update public.payments
       set raw = coalesce(p_raw, raw) || jsonb_build_object('amount_mismatch', p_amount_paisa)
     where id = pay.id;
    raise exception 'Payment % amount mismatch: got % paisa, expected %', pay.id, p_amount_paisa, pay.amount_pkr * 100
      using errcode = '22023';
  end if;

  select * into b from public.bookings where id = pay.booking_id for update;

  update public.payments
     set status = 'succeeded', raw = coalesce(p_raw, raw), updated_at = now()
   where id = pay.id;

  if b.status = 'pending_payment' then
    update public.bookings set status = 'paid' where id = b.id;
    if b.coupon_code is not null then
      update public.talent_coupons set used_count = used_count + 1
       where talent_id = b.talent_id and code = b.coupon_code;
    end if;
  elsif b.status in ('expired', 'cancelled') then
    -- Paid after the order closed: refund it (the close trigger queues the refund).
    update public.bookings set status = 'refunded' where id = b.id;
  end if;

  return jsonb_build_object('booking_id', b.id, 'status', 'succeeded', 'already', false);
end;
$$;
revoke all on function public.booking_payment_succeeded(text, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.booking_payment_succeeded(text, bigint, jsonb) to service_role;

create or replace function public.booking_payment_failed(p_tracker text, p_raw jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay public.payments;
begin
  select * into pay
    from public.payments
   where provider = 'safepay' and kind = 'charge' and provider_ref = p_tracker
   for update;
  if not found then
    raise exception 'Unknown payment tracker %', p_tracker using errcode = 'P0002';
  end if;

  update public.payments
     set status = 'failed', raw = coalesce(p_raw, raw), updated_at = now()
   where id = pay.id and status <> 'succeeded';

  update public.bookings
     set status = 'expired'
   where id = pay.booking_id and status = 'pending_payment';
end;
$$;
revoke all on function public.booking_payment_failed(text, jsonb) from public, anon, authenticated;
grant execute on function public.booking_payment_failed(text, jsonb) to service_role;

-- 7. Refund on close -----------------------------------------------------------------
-- Wallet-paid legacy bookings: refund to wallet as before.
-- Safepay bookings: queue a partial refund payment for what the customer paid minus
-- Safepay's fee and tax (the HEYLO service fee is returned). The server sends it.
create or replace function public.bookings_after_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  charged   integer;
  refund    integer;
  txn       public.wallet_transactions;
  sp_charge public.payments;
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
      -- Legacy wallet booking.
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

      -- Safepay booking.
      if charged is null then
        select * into sp_charge
          from public.payments p
         where p.booking_id = new.id and p.kind = 'charge'
           and p.provider = 'safepay' and p.status = 'succeeded'
         order by p.created_at
         limit 1;

        if found and not exists (
          select 1 from public.payments p
           where p.booking_id = new.id and p.kind = 'refund'
        ) then
          refund := greatest(0, new.total_pkr - public.safepay_kept_fee(new.total_pkr));
          if refund > 0 then
            insert into public.payments (booking_id, kind, provider, provider_ref, amount_pkr, status, raw)
            values (
              new.id, 'refund', 'safepay', null, refund, 'pending',
              jsonb_build_object(
                'note', 'Refund to customer: amount paid minus Safepay fee and tax. HEYLO service fee is returned.',
                'original_tracker', sp_charge.provider_ref
              )
            );
          end if;
        end if;
      end if;
    end if;
  end if;

  return null;
end;
$$;

