-- Customer Orders & Video Delivery support:
-- 1. Allow customers to read signed URLs for their own delivered videos in `deliveries`.
-- 2. Narrow SECURITY DEFINER RPCs for customer order actions (complete, dispute, cancel)
--    so `bookings` stays locked down while respecting `booking_transitions` and audit triggers.

drop policy if exists "deliveries: customer read" on storage.objects;
create policy "deliveries: customer read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'deliveries'
    and exists (
      select 1 from public.bookings b
       where b.id::text = (storage.foldername(name))[1]
         and b.customer_id = (select auth.uid())
    )
  );

create or replace function public.customer_complete_booking(p_booking_id uuid)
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
     and customer_id = (select auth.uid())
     for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if b.status <> 'delivered' then
    raise exception 'Only a delivered order can be marked as completed' using errcode = '23514';
  end if;

  update public.bookings set status = 'completed' where id = b.id;
end;
$$;

create or replace function public.customer_dispute_booking(p_booking_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings;
  cleaned text;
begin
  cleaned := left(btrim(coalesce(p_reason, '')), 500);
  if char_length(cleaned) < 5 then
    raise exception 'Please describe the issue (at least 5 characters)' using errcode = '22023';
  end if;

  select * into b
    from public.bookings
   where id = p_booking_id
     and customer_id = (select auth.uid())
     for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if b.status <> 'delivered' then
    raise exception 'Only a delivered order can be disputed' using errcode = '23514';
  end if;

  update public.bookings set status = 'disputed' where id = b.id;

  insert into public.booking_events (booking_id, actor_id, type, is_internal, data)
  values (b.id, (select auth.uid()), 'note', false, jsonb_build_object('note', 'Customer reported an issue: ' || cleaned));
end;
$$;

create or replace function public.customer_cancel_booking(p_booking_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings;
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
  if b.status not in ('pending_payment', 'paid') then
    raise exception 'This order can no longer be cancelled directly' using errcode = '23514';
  end if;

  update public.bookings set status = 'cancelled' where id = b.id;

  if cleaned is not null then
    insert into public.booking_events (booking_id, actor_id, type, is_internal, data)
    values (b.id, (select auth.uid()), 'note', false, jsonb_build_object('note', 'Cancelled by customer: ' || cleaned));
  end if;
end;
$$;

revoke all on function public.customer_complete_booking(uuid) from public, anon;
revoke all on function public.customer_dispute_booking(uuid, text) from public, anon;
revoke all on function public.customer_cancel_booking(uuid, text) from public, anon;
grant execute on function public.customer_complete_booking(uuid) to authenticated;
grant execute on function public.customer_dispute_booking(uuid, text) to authenticated;
grant execute on function public.customer_cancel_booking(uuid, text) to authenticated;
