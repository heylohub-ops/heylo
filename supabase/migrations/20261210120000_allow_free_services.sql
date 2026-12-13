-- Allow creators to offer a service for free (0 PKR) or at least PKR 270 ($1).

alter table public.services
  drop constraint if exists services_price_pkr_check;

alter table public.services
  add constraint services_price_pkr_check
  check (price_pkr = 0 or price_pkr >= 270);
