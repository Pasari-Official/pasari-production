-- Local Postgres authentication support for staff_profiles.
ALTER TABLE public.staff_profiles
  ADD COLUMN IF NOT EXISTS password_hash text;
