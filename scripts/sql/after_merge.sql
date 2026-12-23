-- Run ONLY after the admin-controls branch is live. The old sell form inserts with the
-- public key, so running this earlier would break it.
drop policy if exists "Anyone can submit" on public.submissions;
