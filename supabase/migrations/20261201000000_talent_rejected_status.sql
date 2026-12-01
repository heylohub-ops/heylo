-- Admins can reject a creator application. Rejected applicants see a notice and can't
-- reapply (talents.user_id is unique); an admin can still approve them later.
alter type public.talent_status add value if not exists 'rejected';
