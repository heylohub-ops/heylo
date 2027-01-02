alter type public.booking_status add value if not exists 'requested' before 'pending_payment';
alter type public.booking_status add value if not exists 'payment_under_review' after 'pending_payment';
