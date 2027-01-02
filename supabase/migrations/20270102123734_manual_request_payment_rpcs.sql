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
      when 'pending_payment' then
        if old.status = 'requested' then
          new.accepted_at := coalesce(new.accepted_at, now());
        end if;
      when 'paid' then
        if old.status = 'requested' then
          new.accepted_at := coalesce(new.accepted_at, now());
        end if;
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

create or replace function public.bookings_after_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  charged       integer;
  refund        integer;
  txn           public.wallet_transactions;
  talent_uid    uuid;
begin
  if tg_op = 'INSERT' then
    insert into public.booking_events (booking_id, actor_id, type, to_status)
    values (new.id, auth.uid(), 'created', new.status);

    if new.status = 'requested' then
      select user_id into talent_uid from public.talents where id = new.talent_id;
      if talent_uid is not null then
        insert into public.notifications (user_id, booking_id, kind, title, body, href)
        values (
          talent_uid,
          new.id,
          'new_request',
          'New order request (' || new.ref_code || ')',
          'For ' || new.recipient_name || ' · ' || new.service_title || '. Accept or decline in Requests.',
          '/studio/requests'
        );
      end if;
    end if;

    return null;
  end if;

  if new.status is distinct from old.status then
    insert into public.booking_events (booking_id, actor_id, type, from_status, to_status)
    values (new.id, auth.uid(), 'status_changed', old.status, new.status);

    if new.status = 'paid' and old.status in ('requested', 'pending_payment', 'payment_under_review') then
      select user_id into talent_uid from public.talents where id = new.talent_id;
      if talent_uid is not null then
        insert into public.notifications (user_id, booking_id, kind, title, body, href)
        values (
          talent_uid,
          new.id,
          'payment_approved',
          'Payment confirmed (' || new.ref_code || ')',
          'For ' || new.recipient_name || ' · Ready for you to record and upload the video.',
          '/studio/deliveries'
        );
      end if;
    end if;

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
  total       integer;
  fee_pct     numeric(5, 2);
  fee_pkr     integer;
  minutes     integer;
  new_id      uuid;
  new_ref     text;
begin
  if uid is null then
    raise exception 'Please sign in to send an order request' using errcode = '42501';
  end if;

  select * into s from public.services where id = p_service_id and active;
  if not found then
    raise exception 'This service is no longer available' using errcode = 'P0002';
  end if;

  select * into t from public.talents where id = s.talent_id;
  if not found then
    raise exception 'This creator is not taking requests right now' using errcode = 'P0002';
  end if;
  if t.status <> 'approved' then
    raise exception 'This creator is not taking requests right now' using errcode = '23514';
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

  subtotal := greatest(0, s.price_pkr - discount);
  if subtotal = 0 then
    service_fee := 0;
  else
    service_fee := round(subtotal * coalesce(settings.service_fee_pct, 0) / 100.0)
                 + case when s.is_urgent then 50 else 30 end;
  end if;
  total   := subtotal + service_fee;
  fee_pct := coalesce(t.platform_fee_pct_override, settings.platform_fee_pct, 20);
  fee_pkr := least(subtotal, round(subtotal * fee_pct / 100.0));
  minutes := coalesce(s.delivery_minutes, s.delivery_hours * 60);

  insert into public.bookings (
    customer_id, talent_id, service_id, service_kind, service_title, is_urgent, delivery_minutes,
    recipient_name, from_name, occasion, instructions, is_gift, allow_public_share,
    status, subtotal_pkr, customer_fee_pkr, safepay_fee_pkr, total_pkr, platform_fee_pct, platform_fee_pkr,
    discount_pkr, coupon_code
  ) values (
    uid, t.id, s.id, s.kind, s.title, s.is_urgent, minutes,
    recipient, sender, p_occasion, brief, coalesce(p_is_gift, false), coalesce(p_allow_share, false),
    'requested', subtotal, service_fee, 0, total, fee_pct, fee_pkr,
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

  return jsonb_build_object(
    'id', new_id,
    'ref_code', new_ref,
    'subtotal_pkr', subtotal,
    'service_fee_pkr', service_fee,
    'safepay_fee_pkr', 0,
    'total_pkr', total,
    'status', 'requested'
  );
end;
$$;

revoke all on function public.customer_start_booking(uuid, text, text, text, text, boolean, boolean, text) from public, anon;
grant execute on function public.customer_start_booking(uuid, text, text, text, text, boolean, boolean, text) to authenticated;

create or replace function public.talent_respond_to_booking(
  p_booking_id uuid,
  p_accept     boolean,
  p_reason     text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings;
begin
  select * into b
    from public.bookings
   where id = p_booking_id
     and talent_id = (select public.current_talent_id())
     for update;
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if b.status not in ('requested', 'paid') then
    raise exception 'This request has already been answered or closed' using errcode = '23514';
  end if;
  if b.status = 'paid' and b.due_at is not null and b.due_at < now() then
    raise exception 'This request has expired' using errcode = '23514';
  end if;

  if not p_accept then
    update public.bookings
       set status = 'declined',
           decline_reason = nullif(left(btrim(coalesce(p_reason, '')), 500), '')
     where id = b.id;
    return;
  end if;

  if b.status = 'requested' then
    if b.total_pkr <= 0 then
      update public.bookings set status = 'paid' where id = b.id;
      if b.coupon_code is not null then
        update public.talent_coupons set used_count = used_count + 1
         where talent_id = b.talent_id and code = b.coupon_code;
      end if;
    else
      update public.bookings set status = 'pending_payment' where id = b.id;
    end if;
  else
    update public.bookings set status = 'accepted' where id = b.id;
  end if;
end;
$$;

create or replace function public.customer_submit_payment_proof(
  p_booking_id     uuid,
  p_method         text,
  p_transaction_id text,
  p_proof_path     text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid     uuid := (select auth.uid());
  b       public.bookings;
  tx      text := left(btrim(coalesce(p_transaction_id, '')), 120);
  m       text := lower(btrim(coalesce(p_method, '')));
  path    text := btrim(coalesce(p_proof_path, ''));
begin
  if uid is null then
    raise exception 'Please sign in first' using errcode = '42501';
  end if;

  if m not in ('jazzcash', 'easypaisa', 'card') then
    raise exception 'Choose JazzCash, Easypaisa, or Bank Card' using errcode = '22023';
  end if;
  if char_length(tx) < 3 then
    raise exception 'Enter a valid Transaction ID (at least 3 characters)' using errcode = '22023';
  end if;

  select * into b
    from public.bookings
   where id = p_booking_id
     and customer_id = uid
     for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if b.status <> 'pending_payment' then
    raise exception 'This order is not waiting for payment proof' using errcode = '23514';
  end if;
  if split_part(path, '/', 1) <> b.id::text or char_length(path) < 5 then
    raise exception 'Please upload a valid payment screenshot' using errcode = '22023';
  end if;

  update public.payments
     set status = 'failed',
         updated_at = now()
   where booking_id = b.id
     and kind = 'charge'
     and status in ('initiated', 'pending');

  insert into public.payments (
    booking_id, kind, provider, method, provider_ref, amount_pkr, status, raw
  ) values (
    b.id,
    'charge',
    'manual',
    m::public.payment_method,
    tx,
    greatest(1, b.total_pkr),
    'pending',
    jsonb_build_object('proof_path', path, 'submitted_at', now())
  );

  update public.bookings
     set status = 'payment_under_review'
   where id = b.id;

  insert into public.booking_events (booking_id, actor_id, type, is_internal, data)
  values (
    b.id,
    uid,
    'note',
    false,
    jsonb_build_object('note', 'Payment proof submitted (' || upper(m) || ' · Tx ID: ' || tx || ')')
  );
end;
$$;

revoke all on function public.customer_submit_payment_proof(uuid, text, text, text) from public, anon;
grant execute on function public.customer_submit_payment_proof(uuid, text, text, text) to authenticated;

create or replace function public.admin_review_payment(
  p_booking_id uuid,
  p_approve    boolean,
  p_reason     text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b       public.bookings;
  pay     public.payments;
  cleaned text := nullif(left(btrim(coalesce(p_reason, '')), 500), '');
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select * into b
    from public.bookings
   where id = p_booking_id
     for update;
  if not found then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;
  if b.status <> 'payment_under_review' then
    raise exception 'This booking is not awaiting payment review' using errcode = '23514';
  end if;

  select * into pay
    from public.payments
   where booking_id = b.id
     and kind = 'charge'
     and status = 'pending'
   order by created_at desc
   limit 1
   for update;

  if p_approve then
    if found then
      update public.payments
         set status = 'succeeded',
             raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('approved_by', auth.uid(), 'approved_at', now()),
             updated_at = now()
       where id = pay.id;
    end if;

    update public.bookings set status = 'paid' where id = b.id;

    if b.coupon_code is not null then
      update public.talent_coupons set used_count = used_count + 1
       where talent_id = b.talent_id and code = b.coupon_code;
    end if;

    insert into public.booking_events (booking_id, actor_id, type, is_internal, data)
    values (
      b.id,
      auth.uid(),
      'note',
      false,
      jsonb_build_object('note', 'Payment verified and approved' || coalesce(' (Tx ID: ' || pay.provider_ref || ')', ''))
    );
  else
    if found then
      update public.payments
         set status = 'failed',
             raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('rejected_by', auth.uid(), 'rejected_at', now(), 'rejection_reason', cleaned),
             updated_at = now()
       where id = pay.id;
    end if;

    update public.bookings set status = 'pending_payment' where id = b.id;

    insert into public.booking_events (booking_id, actor_id, type, is_internal, data)
    values (
      b.id,
      auth.uid(),
      'note',
      false,
      jsonb_build_object('note', 'Payment proof rejected: ' || coalesce(cleaned, 'Please double-check the transaction ID and screenshot and try again.'))
    );
  end if;
end;
$$;

revoke all on function public.admin_review_payment(uuid, boolean, text) from public, anon;
grant execute on function public.admin_review_payment(uuid, boolean, text) to authenticated;

create or replace function public.talent_deliver_booking(
  p_booking_id uuid,
  p_storage_path text,
  p_mime_type text,
  p_size_bytes bigint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings;
begin
  select * into b
    from public.bookings
   where id = p_booking_id
     and talent_id = (select public.current_talent_id())
     for update;
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if b.status not in ('paid', 'accepted', 'in_progress') then
    raise exception 'This request is not waiting for a video' using errcode = '23514';
  end if;
  if split_part(p_storage_path, '/', 1) <> b.id::text then
    raise exception 'Invalid file path' using errcode = '22023';
  end if;

  update public.deliveries set is_current = false where booking_id = b.id and is_current;
  insert into public.deliveries (booking_id, storage_path, mime_type, size_bytes, is_current, created_by)
  values (b.id, p_storage_path, p_mime_type, nullif(p_size_bytes, 0), true, (select auth.uid()));

  update public.bookings set status = 'delivered' where id = b.id;
end;
$$;

create or replace function public.customer_cancel_booking(p_booking_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b       public.bookings;
  cleaned text;
begin
  cleaned := nullif(left(btrim(coalesce(p_reason, '')), 500), '');

  select * into b
    from public.bookings
   where id = p_booking_id
     and customer_id = (select auth.uid())
     for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if b.status not in ('requested', 'pending_payment', 'paid') then
    raise exception 'This order can no longer be cancelled directly' using errcode = '23514';
  end if;

  update public.bookings set status = 'cancelled' where id = b.id;

  if cleaned is not null then
    insert into public.booking_events (booking_id, actor_id, type, is_internal, data)
    values (b.id, (select auth.uid()), 'note', false, jsonb_build_object('note', 'Cancelled by customer: ' || cleaned));
  end if;
end;
$$;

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
   where (status = 'requested' and created_at < now() - interval '7 days')
      or (status = 'pending_payment' and coalesce(accepted_at, created_at) < now() - interval '48 hours');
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
