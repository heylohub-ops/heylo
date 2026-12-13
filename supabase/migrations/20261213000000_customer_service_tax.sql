-- Customer service tax: PKR 30 on standard orders, PKR 50 on urgent (<= 1h) videos,
-- added on top of any configured percentage service fee and paid via wallet.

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
  urgent_order boolean;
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

  subtotal     := greatest(0, s.price_pkr - discount);
  urgent_order := s.is_urgent or coalesce(s.delivery_hours, 24) <= 1;
  service_fee  := round(subtotal * coalesce(settings.service_fee_pct, 0) / 100.0)
                + case when urgent_order then 50 else 30 end;
  total        := subtotal + service_fee;
  fee_pct      := coalesce(t.platform_fee_pct_override, settings.platform_fee_pct, 20);
  fee_pkr      := least(subtotal, round(subtotal * fee_pct / 100.0));
  minutes      := coalesce(s.delivery_minutes, s.delivery_hours * 60);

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
    uid, t.id, s.id, s.kind, s.title, urgent_order, minutes,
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
