/*
  # Add email to pastor_profiles

  Adds an email column to pastor_profiles so we can display pastor email
  addresses in the community list without querying auth.users directly.
*/

ALTER TABLE pastor_profiles
ADD COLUMN IF NOT EXISTS email text;

-- Best-effort backfill from auth.users where possible
UPDATE pastor_profiles p
SET email = u.email
FROM auth.users u
WHERE u.id = p.id
AND p.email IS NULL;



