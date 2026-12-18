-- Each creator can have at most two video services: one standard and one urgent.

-- Remove duplicate video services first, keeping the most recently updated row.
delete from public.services s
using public.services keep
where s.kind = 'video'
  and keep.kind = 'video'
  and s.talent_id = keep.talent_id
  and s.is_urgent = keep.is_urgent
  and (s.updated_at, s.id) < (keep.updated_at, keep.id);

create unique index if not exists services_one_per_talent_urgency_idx
  on public.services (talent_id, is_urgent)
  where kind = 'video';
