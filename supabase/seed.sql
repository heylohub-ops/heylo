-- HEYLO local seed data. Runs on `supabase db reset` (local only, NOT on `db push`).
-- Production needs categories inserted via a data migration or the admin dashboard.

insert into public.categories (slug, name, icon, sort_order) values
  ('actors',     'Actors',       'clapperboard', 10),
  ('creators',   'Creators',     'sparkles',     20),
  ('singers',    'Singers',      'mic',          30),
  ('cricketers', 'Cricketers',   'trophy',       40),
  ('comedians',  'Comedians',    'laugh',        50),
  ('sports',          'Sports stars',    'medal',       60),
  ('hosts',           'Hosts',           'tv',          70),
  ('financial-gurus', 'Financial gurus', 'trending-up', 80)
on conflict (slug) do update
  set name = excluded.name,
      icon = excluded.icon,
      sort_order = excluded.sort_order;

-- Singleton settings row (the migration also creates it with defaults).
insert into public.platform_settings (id, platform_fee_pct, currency) values
  (true, 20, 'PKR')
on conflict (id) do update
  set platform_fee_pct = excluded.platform_fee_pct,
      currency = excluded.currency;
