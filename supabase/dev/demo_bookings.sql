-- DEV ONLY. Creates a few paid demo bookings so you can try Studio > Requests/Deliveries
-- without placing orders through /book/<slug> (the real fan booking flow). Run in the Supabase
-- SQL editor. Never run in production.
--
-- 1. Set the two values below.
--      creator_slug   : the slug of an approved creator (talents.slug)
--      customer_email : any existing account that is NOT that creator (profiles.email)
-- 2. Run the whole script.

do $$
declare
  creator_slug   text := 'your-creator-slug';
  customer_email text := 'fan@example.com';
  t public.talents;
  c uuid;
  fee numeric := 20;
  rec record;
begin
  select * into t from public.talents where slug = creator_slug and status = 'approved';
  if not found then raise exception 'No approved creator with slug %', creator_slug; end if;
  select id into c from public.profiles where email = customer_email;
  if c is null then raise exception 'No account with email %', customer_email; end if;

  for rec in
    select * from (values
      ('Ayesha',  'Sara',  'birthday',     'Wish Ayesha a happy 25th birthday! She loves your drama serials.', false, 4320, 3000),
      ('Hamza',   'Bilal', 'motivation',   'Hamza has his CSS exam next week, please give him some motivation.', true, 60, 6000),
      ('Zainab',  null,    'eid',          'Eid Mubarak message for my mother Zainab.',                          false, 2880, 2500)
    ) as v(recipient, from_name, occasion, instructions, urgent, minutes, price)
  loop
    insert into public.bookings (
      customer_id, talent_id, service_kind, service_title, is_urgent, delivery_minutes,
      recipient_name, from_name, occasion, instructions, is_gift, allow_public_share,
      subtotal_pkr, total_pkr, platform_fee_pct, platform_fee_pkr
    ) values (
      c, t.id, 'video', case when rec.urgent then 'Urgent video message' else 'Personal video message' end,
      rec.urgent, rec.minutes, rec.recipient, rec.from_name, rec.occasion, rec.instructions, true, false,
      rec.price, rec.price, fee, round(rec.price * fee / 100)
    );
  end loop;

  -- pending_payment -> paid sets paid_at and due_at through the booking trigger.
  update public.bookings set status = 'paid'
   where talent_id = t.id and customer_id = c and status = 'pending_payment';
end $$;
