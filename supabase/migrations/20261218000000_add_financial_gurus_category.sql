-- Add the Financial gurus category to production and local databases.
insert into public.categories (slug, name, icon, sort_order) values
  ('financial-gurus', 'Financial gurus', 'trending-up', 80)
on conflict (slug) do update
  set name = excluded.name,
      icon = excluded.icon,
      sort_order = excluded.sort_order;
