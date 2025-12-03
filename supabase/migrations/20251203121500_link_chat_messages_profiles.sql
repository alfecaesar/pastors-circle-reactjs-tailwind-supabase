/*
  # Link chat messages to pastor profiles

  Adds a foreign key so Supabase can resolve the relationship used when we
  select `sender_profile:pastor_profiles(...)` from `pastor_chat_messages`.
*/

ALTER TABLE pastor_chat_messages
ADD CONSTRAINT pastor_chat_messages_profile_fk
FOREIGN KEY (sender_id) REFERENCES pastor_profiles(id) ON DELETE CASCADE;


