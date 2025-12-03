/*
  # Mentorship group content

  Adds per-group content tables for mentorship resources, webinars,
  announcements and events. Group owner (creator) can manage content;
  members have view-only access.
*/

-- Resources (documents, links, reading)
CREATE TABLE IF NOT EXISTS mentorship_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid REFERENCES mentorship_groups(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  url text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Webinars (live or recorded)
CREATE TABLE IF NOT EXISTS mentorship_webinars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid REFERENCES mentorship_groups(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  start_time timestamptz,
  end_time timestamptz,
  join_url text,
  recording_url text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Announcements
CREATE TABLE IF NOT EXISTS mentorship_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid REFERENCES mentorship_groups(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  body text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Events (meetups, retreats, etc.)
CREATE TABLE IF NOT EXISTS mentorship_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid REFERENCES mentorship_groups(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  location text,
  start_time timestamptz,
  end_time timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE mentorship_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentorship_webinars ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentorship_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentorship_events ENABLE ROW LEVEL SECURITY;

-- Helper expression: "is this user the owner of this group?"
-- (owner is mentorship_groups.created_by)

CREATE POLICY "Members can view group resources"
  ON mentorship_resources FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mentorship_members m
      WHERE m.group_id = mentorship_resources.group_id
      AND m.user_id = auth.uid()
    )
  );

CREATE POLICY "Group owner can manage resources"
  ON mentorship_resources FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mentorship_groups g
      WHERE g.id = mentorship_resources.group_id
      AND g.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM mentorship_groups g
      WHERE g.id = mentorship_resources.group_id
      AND g.created_by = auth.uid()
    )
  );

CREATE POLICY "Members can view webinars"
  ON mentorship_webinars FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mentorship_members m
      WHERE m.group_id = mentorship_webinars.group_id
      AND m.user_id = auth.uid()
    )
  );

CREATE POLICY "Group owner can manage webinars"
  ON mentorship_webinars FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mentorship_groups g
      WHERE g.id = mentorship_webinars.group_id
      AND g.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM mentorship_groups g
      WHERE g.id = mentorship_webinars.group_id
      AND g.created_by = auth.uid()
    )
  );

CREATE POLICY "Members can view announcements"
  ON mentorship_announcements FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mentorship_members m
      WHERE m.group_id = mentorship_announcements.group_id
      AND m.user_id = auth.uid()
    )
  );

CREATE POLICY "Group owner can manage announcements"
  ON mentorship_announcements FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mentorship_groups g
      WHERE g.id = mentorship_announcements.group_id
      AND g.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM mentorship_groups g
      WHERE g.id = mentorship_announcements.group_id
      AND g.created_by = auth.uid()
    )
  );

CREATE POLICY "Members can view events"
  ON mentorship_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mentorship_members m
      WHERE m.group_id = mentorship_events.group_id
      AND m.user_id = auth.uid()
    )
  );

CREATE POLICY "Group owner can manage events"
  ON mentorship_events FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mentorship_groups g
      WHERE g.id = mentorship_events.group_id
      AND g.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM mentorship_groups g
      WHERE g.id = mentorship_events.group_id
      AND g.created_by = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_mentorship_resources_group_id ON mentorship_resources(group_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_webinars_group_id ON mentorship_webinars(group_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_announcements_group_id ON mentorship_announcements(group_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_events_group_id ON mentorship_events(group_id);



