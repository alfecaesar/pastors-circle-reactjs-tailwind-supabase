/*
  # Link chat participants to profiles

  Establishes an explicit foreign key between `pastor_chat_participants.user_id`
  and `pastor_profiles.id` so PostgREST can automatically discover the
  relationship used by the chat widget's select query.
*/

ALTER TABLE pastor_chat_participants
ADD CONSTRAINT pastor_chat_participants_profile_fk
FOREIGN KEY (user_id) REFERENCES pastor_profiles(id) ON DELETE CASCADE;


