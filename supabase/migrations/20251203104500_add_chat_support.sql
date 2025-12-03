/*
  # Pastor Chat Support

  Adds lightweight direct messaging infrastructure so pastors can start
  one-on-one chats with realtime updates that power the floating chat
  widget in the app.
*/

CREATE TABLE IF NOT EXISTS pastor_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_group boolean DEFAULT false,
  last_message_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pastor_chat_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid REFERENCES pastor_chats(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(thread_id, user_id)
);

CREATE TABLE IF NOT EXISTS pastor_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid REFERENCES pastor_chats(id) ON DELETE CASCADE NOT NULL,
  sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE pastor_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE pastor_chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE pastor_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view their chats"
  ON pastor_chats FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM pastor_chat_participants p
      WHERE p.thread_id = pastor_chats.id
      AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Participants can update metadata"
  ON pastor_chats FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM pastor_chat_participants p
      WHERE p.thread_id = pastor_chats.id
      AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM pastor_chat_participants p
      WHERE p.thread_id = pastor_chats.id
      AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Creators can create chats"
  ON pastor_chats FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Creators can delete their chats"
  ON pastor_chats FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "Participants can view membership"
  ON pastor_chat_participants FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM pastor_chat_participants p2
      WHERE p2.thread_id = pastor_chat_participants.thread_id
      AND p2.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can add themselves to chats they create"
  ON pastor_chat_participants FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Participants can leave chats"
  ON pastor_chat_participants FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Participants can view messages"
  ON pastor_chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM pastor_chat_participants p
      WHERE p.thread_id = pastor_chat_messages.thread_id
      AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Participants can send messages"
  ON pastor_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM pastor_chat_participants p
      WHERE p.thread_id = pastor_chat_messages.thread_id
      AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Authors can delete their messages"
  ON pastor_chat_messages FOR DELETE
  TO authenticated
  USING (auth.uid() = sender_id);

CREATE INDEX IF NOT EXISTS idx_pastor_chat_participants_thread_id ON pastor_chat_participants(thread_id);
CREATE INDEX IF NOT EXISTS idx_pastor_chat_participants_user_id ON pastor_chat_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_pastor_chat_messages_thread_id ON pastor_chat_messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_pastor_chat_messages_sender_id ON pastor_chat_messages(sender_id);

CREATE OR REPLACE FUNCTION update_pastor_chat_last_message()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE pastor_chats
  SET last_message_at = NEW.created_at
  WHERE id = NEW.thread_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_pastor_chat_last_message ON pastor_chat_messages;
CREATE TRIGGER trg_update_pastor_chat_last_message
AFTER INSERT ON pastor_chat_messages
FOR EACH ROW
EXECUTE FUNCTION update_pastor_chat_last_message();

CREATE OR REPLACE FUNCTION create_direct_chat(partner_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  found_thread uuid;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Must be authenticated to start chat';
  END IF;

  IF partner_id IS NULL OR partner_id = current_user_id THEN
    RAISE EXCEPTION 'Invalid partner';
  END IF;

  SELECT pc.id
  INTO found_thread
  FROM pastor_chats pc
  JOIN pastor_chat_participants p1 ON p1.thread_id = pc.id AND p1.user_id = current_user_id
  JOIN pastor_chat_participants p2 ON p2.thread_id = pc.id AND p2.user_id = partner_id
  WHERE pc.is_group = false
  LIMIT 1;

  IF found_thread IS NOT NULL THEN
    RETURN found_thread;
  END IF;

  INSERT INTO pastor_chats (created_by, is_group)
  VALUES (current_user_id, false)
  RETURNING id INTO found_thread;

  INSERT INTO pastor_chat_participants (thread_id, user_id)
  VALUES
    (found_thread, current_user_id),
    (found_thread, partner_id);

  RETURN found_thread;
END;
$$;

GRANT EXECUTE ON FUNCTION create_direct_chat(partner_id uuid) TO authenticated;


