-- Customer booking flow: fans can place an order with a creator.
--
-- 1. platform_settings.test_payments_enabled: until a real gateway (Safepay / JazzCash /
--    easypaisa) is wired up, a placed order is marked paid immediately with a `test`
--    payment row. The switch lives in the database (not an env var) because the RPC
--    below is callable straight from PostgREST and must not trust the client.
--    TURN THIS OFF before launch / once the gateway webhook marks bookings paid.
-- 2. customer_create_booking(): the only way a customer creates a booking. Prices,
--    commission and delivery window are computed here from the service row, never
--    taken from the client.
-- 3. run_booking_housekeeping(): expires overdue/unpaid orders and auto-completes
--    delivered ones after platform_settings.auto_complete_hours. Scheduled with pg_cron
--    when the extension is available.

-- 1. Test payments switch ------------------------------------------------------------
alter table public.platform_settings
  add column if not exists test_payments_enabled boolean not null default true;

comment on column public.platform_settings.test_payments_enabled is
  'When true, new orders are marked paid immediately with a provider=test payment. Turn off once a real payment gateway is live.';

-- 2. Create a booking --------------------------------------------------------------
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
  fee_pct      numeric(5, 2);
  fee_pkr      integer;
  minutes      integer;
  new_id       uuid;
  new_ref      text;
  new_status   public.booking_status := 'pending_payment';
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

  subtotal := greatest(0, s.price_pkr - discount);
  fee_pct  := coalesce(t.platform_fee_pct_override, settings.platform_fee_pct, 20);
  fee_pkr  := least(subtotal, round(subtotal * fee_pct / 100.0));
  minutes  := coalesce(s.delivery_minutes, s.delivery_hours * 60);

  insert into public.bookings (
    customer_id, talent_id, service_id, service_kind, service_title, is_urgent, delivery_minutes,
    recipient_name, from_name, occasion, instructions, is_gift, allow_public_share,
    subtotal_pkr, customer_fee_pkr, total_pkr, platform_fee_pct, platform_fee_pkr
  ) values (
    uid, t.id, s.id, s.kind, s.title, s.is_urgent, minutes,
    recipient, sender, p_occasion, brief, coalesce(p_is_gift, false), coalesce(p_allow_share, false),
    subtotal, 0, subtotal, fee_pct, fee_pkr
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

  if coalesce(settings.test_payments_enabled, false) and subtotal > 0 then
    insert into public.payments (booking_id, kind, provider, provider_ref, amount_pkr, status)
    values (new_id, 'charge', 'test', new_ref, subtotal, 'succeeded');
    update public.bookings set status = 'paid' where id = new_id;
    new_status := 'paid';
  elsif subtotal = 0 then
    -- Fully discounted: nothing to charge.
    update public.bookings set status = 'paid' where id = new_id;
    new_status := 'paid';
  end if;

  return jsonb_build_object('id', new_id, 'ref_code', new_ref, 'total_pkr', subtotal, 'status', new_status);
end;
$$;

revoke all on function public.customer_create_booking(uuid, text, text, text, text, boolean, boolean, text) from public, anon;
grant execute on function public.customer_create_booking(uuid, text, text, text, text, boolean, boolean, text) to authenticated;

-- 3. Housekeeping ------------------------------------------------------------------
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

  return jsonb_build_object('expired_unpaid', n_unpaid, 'expired_overdue', n_overdue, 'auto_completed', n_completed);
end;
$$;

revoke all on function public.run_booking_housekeeping() from public, anon, authenticated;

-- Schedule every 15 minutes when pg_cron is available. Never fail the migration over it:
-- if this is skipped, enable pg_cron in Supabase (Database > Extensions) and run the
-- cron.schedule call by hand.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('heylo-booking-housekeeping', '*/15 * * * *', 'select public.run_booking_housekeeping();');
exception when others then
  raise notice 'pg_cron not available, booking housekeeping not scheduled: %', sqlerrm;
end $$;
