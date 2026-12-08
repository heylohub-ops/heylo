-- NayaPay payout method. Kept in its own migration because Postgres can't use a new enum value
-- in the same transaction that adds it (SQLSTATE 55P04), and 20261205000000 uses 'nayapay' in a
-- check constraint.
alter type public.payment_method add value if not exists 'nayapay';
