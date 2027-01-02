-- Fold payment processing costs into customer_fee_pkr (HEYLO service fee) instead of
-- billing a separate safepay_fee_pkr line item, and issue 100% refunds on Safepay
-- cancellations, rejections, and expiries.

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
  base_fee    integer;
  base        integer;
  charged     integer;
  service_fee integer;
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
  base_fee    := round(subtotal * coalesce(settings.service_fee_pct, 0) / 100.0)
               + case when s.is_urgent then 50 else 30 end;
  base        := subtotal + base_fee;
  charged     := public.safepay_charge_total(base);
  service_fee := greatest(0, charged - subtotal);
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
    subtotal, service_fee, 0, charged, fee_pct, fee_pkr,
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
    'safepay_fee_pkr', 0,
    'total_pkr', charged,
    'status', case when charged = 0 then 'paid' else 'pending_payment' end
  );
end;
$$;

revoke all on function public.customer_start_booking(uuid, text, text, text, text, boolean, boolean, text) from public, anon;
grant execute on function public.customer_start_booking(uuid, text, text, text, text, boolean, boolean, text) to authenticated;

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
          refund := greatest(0, new.total_pkr);
          if refund > 0 then
            insert into public.payments (booking_id, kind, provider, provider_ref, amount_pkr, status, raw)
            values (
              new.id, 'refund', 'safepay', null, refund, 'pending',
              jsonb_build_object(
                'note', 'Full refund to customer (100% of amount paid).',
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
