-- Creator Studio, phase 3: payout account + payout requests.
--
-- A creator saves where they want to be paid (JazzCash / easypaisa / Raast / bank) and can
-- request a payout of their available balance. Admins still pay manually and post the
-- `payout` ledger entry (see docs/ARCHITECTURE.md section 9); this only creates the request.

create table public.payout_accounts (
  talent_id      uuid primary key references public.talents (id) on delete cascade,
  method         public.payment_method not null check (method in ('jazzcash', 'easypaisa', 'raast', 'bank_transfer')),
  account_title  text not null check (char_length(account_title) between 2 and 80),
  -- Mobile number (wallets / Raast) or IBAN (bank). Only the creator and admins can read it.
  account_number text not null check (char_length(account_number) between 8 and 34),
  bank_name      text check (char_length(bank_name) <= 80),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create trigger set_updated_at before update on public.payout_accounts
  for each row execute function public.set_updated_at();

alter table public.payout_accounts enable row level security;

create policy "admin all" on public.payout_accounts
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "owner manage payout account" on public.payout_accounts
  for all to authenticated
  using (talent_id = (select public.current_talent_id()))
  with check (talent_id = (select public.current_talent_id()));

-- Request a payout. Available = ledger balance minus payouts already requested but not paid.
create or replace function public.talent_request_payout(p_amount_pkr integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  tid uuid := (select public.current_talent_id());
  acct public.payout_accounts;
  balance bigint;
  reserved bigint;
  min_payout constant integer := 1000; -- open product question: minimum payout
  new_id uuid;
begin
  if tid is null then
    raise exception 'Only creators can request payouts' using errcode = '42501';
  end if;
  if not exists (select 1 from public.talents where id = tid and status = 'approved') then
    raise exception 'Your creator account is not active' using errcode = '42501';
  end if;

  select * into acct from public.payout_accounts where talent_id = tid;
  if not found then
    raise exception 'Add your payout details first' using errcode = '23514';
  end if;

  -- Serialise concurrent requests from the same creator.
  perform 1 from public.talents where id = tid for update;

  select coalesce(sum(amount_pkr), 0) into balance from public.ledger_entries where talent_id = tid;
  select coalesce(sum(amount_pkr), 0) into reserved
    from public.payouts where talent_id = tid and status in ('pending', 'processing');

  if p_amount_pkr < min_payout then
    raise exception 'The minimum payout is PKR %', min_payout using errcode = '23514';
  end if;
  if p_amount_pkr > balance - reserved then
    raise exception 'That is more than your available balance' using errcode = '23514';
  end if;

  insert into public.payouts (talent_id, amount_pkr, status, method, destination, created_by)
  values (
    tid, p_amount_pkr, 'pending', acct.method,
    -- masked for display; admins read the full number from payout_accounts
    '••••' || right(acct.account_number, 4),
    (select auth.uid())
  )
  returning id into new_id;

  return new_id;
end;
$$;

revoke all on function public.talent_request_payout(integer) from public, anon;
grant execute on function public.talent_request_payout(integer) to authenticated;
