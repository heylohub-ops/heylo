-- Add Advice and Shoutout to booking occasions so customer_create_booking()
-- accepts them alongside the existing occasion slugs.

insert into public.occasions (slug, label, emoji, sort_order, active) values
  ('advice',   'Advice',   '💡', 70, true),
  ('shoutout', 'Shoutout', '📣', 80, true)
on conflict (slug) do update
  set label = excluded.label,
      emoji = excluded.emoji,
      sort_order = excluded.sort_order,
      active = true;
