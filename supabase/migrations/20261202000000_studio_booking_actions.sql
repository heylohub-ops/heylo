-- Creator Studio, phase 2: let a creator answer and deliver their own bookings.
--
-- Bookings/deliveries are not writable by users directly (no UPDATE policy). Instead of a
-- service-role key, creators call these narrow SECURITY DEFINER functions. Each one checks
-- in SQL that the booking belongs to the caller's talent row and is in the right state;
-- the bookings_before_update trigger still enforces the booking_transitions state machine,
-- and bookings_after_write still records the audit event.

create or replace function public.talent_respond_to_booking(
  p_booking_id uuid,
  p_accept boolean,
  p_reason text default null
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
  if b.status <> 'paid' then
    raise exception 'This request has already been answered or closed' using errcode = '23514';
  end if;
  if b.due_at is not null and b.due_at < now() then
    raise exception 'This request has expired' using errcode = '23514';
  end if;

  if p_accept then
    update public.bookings set status = 'accepted' where id = b.id;
  else
    update public.bookings
       set status = 'declined',
           decline_reason = nullif(left(btrim(coalesce(p_reason, '')), 500), '')
     where id = b.id;
  end if;
end;
$$;

-- Called after the video has been uploaded to the private `deliveries` bucket.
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
  if b.status not in ('accepted', 'in_progress') then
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

revoke all on function public.talent_respond_to_booking(uuid, boolean, text) from public, anon;
revoke all on function public.talent_deliver_booking(uuid, text, text, bigint) from public, anon;
grant execute on function public.talent_respond_to_booking(uuid, boolean, text) to authenticated;
grant execute on function public.talent_deliver_booking(uuid, text, text, bigint) to authenticated;

-- Storage: a creator may upload to, and preview from, `deliveries/<booking id>/...` for
-- their own bookings. (Uploads only while the booking is waiting for a video.)
create policy "deliveries: talent upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'deliveries'
    and exists (
      select 1 from public.bookings b
       where b.id::text = (storage.foldername(name))[1]
         and b.talent_id = (select public.current_talent_id())
         and b.status in ('accepted', 'in_progress')
    )
  );

create policy "deliveries: talent read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'deliveries'
    and exists (
      select 1 from public.bookings b
       where b.id::text = (storage.foldername(name))[1]
         and b.talent_id = (select public.current_talent_id())
    )
  );
