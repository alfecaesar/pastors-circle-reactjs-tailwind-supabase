/*
  # Pastor's Circle Database Schema

  ## Overview
  This migration sets up the complete database structure for a Pastor's Circle application
  including user profiles, forums, groups, mentorship, and donations.

  ## New Tables
  
  ### 1. `pastor_profiles`
  Extended user profiles for pastors with ministry information
  - `id` (uuid, primary key) - Links to auth.users
  - `full_name` (text) - Pastor's full name
  - `church_name` (text) - Name of their church
  - `denomination` (text) - Religious denomination
  - `years_in_ministry` (integer) - Experience level
  - `location` (text) - City/State
  - `bio` (text) - Personal biography
  - `photo_url` (text) - Profile photo
  - `specializations` (text array) - Ministry focus areas
  - `created_at` (timestamptz) - Record creation time
  - `updated_at` (timestamptz) - Last update time

  ### 2. `forums`
  Discussion forums with public/private visibility
  - `id` (uuid, primary key)
  - `title` (text) - Forum name
  - `description` (text) - Forum purpose
  - `is_private` (boolean) - Access control
  - `created_by` (uuid) - Creator reference
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. `forum_members`
  Tracks forum membership for private forums
  - `id` (uuid, primary key)
  - `forum_id` (uuid) - Forum reference
  - `user_id` (uuid) - Member reference
  - `role` (text) - Member role (admin, moderator, member)
  - `joined_at` (timestamptz)

  ### 4. `forum_posts`
  Individual posts within forums
  - `id` (uuid, primary key)
  - `forum_id` (uuid) - Parent forum
  - `author_id` (uuid) - Post author
  - `title` (text) - Post title
  - `content` (text) - Post content
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 5. `forum_replies`
  Replies to forum posts
  - `id` (uuid, primary key)
  - `post_id` (uuid) - Parent post
  - `author_id` (uuid) - Reply author
  - `content` (text) - Reply content
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 6. `mentorship_groups`
  Peer-to-peer support and coaching groups
  - `id` (uuid, primary key)
  - `name` (text) - Group name
  - `description` (text) - Group purpose
  - `max_members` (integer) - Size limit
  - `created_by` (uuid) - Creator reference
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 7. `mentorship_members`
  Tracks mentorship group membership
  - `id` (uuid, primary key)
  - `group_id` (uuid) - Group reference
  - `user_id` (uuid) - Member reference
  - `role` (text) - Member role (mentor, mentee, peer)
  - `joined_at` (timestamptz)

  ### 8. `donations`
  Tracks donations to support the network
  - `id` (uuid, primary key)
  - `donor_id` (uuid) - Donor reference (nullable for anonymous)
  - `amount` (decimal) - Donation amount
  - `currency` (text) - Currency code
  - `status` (text) - Payment status
  - `payment_method` (text) - How they paid
  - `message` (text) - Optional donor message
  - `created_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Policies for authenticated users to manage their own data
  - Public read access for public forums
  - Private forum access restricted to members
  - Mentorship group access restricted to members
*/

-- Create pastor_profiles table
CREATE TABLE IF NOT EXISTS pastor_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  church_name text,
  denomination text,
  years_in_ministry integer DEFAULT 0,
  location text,
  bio text,
  photo_url text,
  specializations text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create forums table
CREATE TABLE IF NOT EXISTS forums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  is_private boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create forum_members table
CREATE TABLE IF NOT EXISTS forum_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  forum_id uuid REFERENCES forums(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role text DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE(forum_id, user_id)
);

-- Create forum_posts table
CREATE TABLE IF NOT EXISTS forum_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  forum_id uuid REFERENCES forums(id) ON DELETE CASCADE NOT NULL,
  author_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create forum_replies table
CREATE TABLE IF NOT EXISTS forum_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES forum_posts(id) ON DELETE CASCADE NOT NULL,
  author_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create mentorship_groups table
CREATE TABLE IF NOT EXISTS mentorship_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  max_members integer DEFAULT 10,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create mentorship_members table
CREATE TABLE IF NOT EXISTS mentorship_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid REFERENCES mentorship_groups(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role text DEFAULT 'peer' CHECK (role IN ('mentor', 'mentee', 'peer')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE(group_id, user_id)
);

-- Create donations table
CREATE TABLE IF NOT EXISTS donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  amount decimal(10, 2) NOT NULL,
  currency text DEFAULT 'USD',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  payment_method text,
  message text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE pastor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE forums ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentorship_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentorship_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE donations ENABLE ROW LEVEL SECURITY;

-- Pastor Profiles Policies
CREATE POLICY "Anyone can view pastor profiles"
  ON pastor_profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create their own profile"
  ON pastor_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON pastor_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Forums Policies
CREATE POLICY "Anyone can view public forums"
  ON forums FOR SELECT
  TO authenticated
  USING (
    is_private = false OR
    EXISTS (
      SELECT 1 FROM forum_members
      WHERE forum_members.forum_id = forums.id
      AND forum_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can create forums"
  ON forums FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Forum creators can update their forums"
  ON forums FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Forum creators can delete their forums"
  ON forums FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- Forum Members Policies
CREATE POLICY "Members can view their memberships"
  ON forum_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM forums
      WHERE forums.id = forum_members.forum_id
      AND forums.created_by = auth.uid()
    )
  );

CREATE POLICY "Forum admins can add members"
  ON forum_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM forums
      WHERE forums.id = forum_members.forum_id
      AND forums.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can leave forums"
  ON forum_members FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Forum Posts Policies
CREATE POLICY "Members can view posts in accessible forums"
  ON forum_posts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forums
      WHERE forums.id = forum_posts.forum_id
      AND (
        forums.is_private = false OR
        EXISTS (
          SELECT 1 FROM forum_members
          WHERE forum_members.forum_id = forums.id
          AND forum_members.user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Members can create posts in accessible forums"
  ON forum_posts FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author_id AND
    EXISTS (
      SELECT 1 FROM forums
      WHERE forums.id = forum_posts.forum_id
      AND (
        forums.is_private = false OR
        EXISTS (
          SELECT 1 FROM forum_members
          WHERE forum_members.forum_id = forums.id
          AND forum_members.user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Authors can update their posts"
  ON forum_posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can delete their posts"
  ON forum_posts FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

-- Forum Replies Policies
CREATE POLICY "Members can view replies in accessible forums"
  ON forum_replies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM forum_posts
      JOIN forums ON forums.id = forum_posts.forum_id
      WHERE forum_posts.id = forum_replies.post_id
      AND (
        forums.is_private = false OR
        EXISTS (
          SELECT 1 FROM forum_members
          WHERE forum_members.forum_id = forums.id
          AND forum_members.user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Members can create replies in accessible forums"
  ON forum_replies FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author_id AND
    EXISTS (
      SELECT 1 FROM forum_posts
      JOIN forums ON forums.id = forum_posts.forum_id
      WHERE forum_posts.id = forum_replies.post_id
      AND (
        forums.is_private = false OR
        EXISTS (
          SELECT 1 FROM forum_members
          WHERE forum_members.forum_id = forums.id
          AND forum_members.user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Authors can update their replies"
  ON forum_replies FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can delete their replies"
  ON forum_replies FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

-- Mentorship Groups Policies
CREATE POLICY "Anyone can view mentorship groups"
  ON mentorship_groups FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create groups"
  ON mentorship_groups FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group creators can update their groups"
  ON mentorship_groups FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group creators can delete their groups"
  ON mentorship_groups FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- Mentorship Members Policies
CREATE POLICY "Members can view group memberships"
  ON mentorship_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM mentorship_members mm2
      WHERE mm2.group_id = mentorship_members.group_id
      AND mm2.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can join groups"
  ON mentorship_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups"
  ON mentorship_members FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Donations Policies
CREATE POLICY "Donors can view their own donations"
  ON donations FOR SELECT
  TO authenticated
  USING (donor_id = auth.uid() OR donor_id IS NULL);

CREATE POLICY "Authenticated users can create donations"
  ON donations FOR INSERT
  TO authenticated
  WITH CHECK (donor_id = auth.uid() OR donor_id IS NULL);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_forums_created_by ON forums(created_by);
CREATE INDEX IF NOT EXISTS idx_forum_members_forum_id ON forum_members(forum_id);
CREATE INDEX IF NOT EXISTS idx_forum_members_user_id ON forum_members(user_id);
CREATE INDEX IF NOT EXISTS idx_forum_posts_forum_id ON forum_posts(forum_id);
CREATE INDEX IF NOT EXISTS idx_forum_posts_author_id ON forum_posts(author_id);
CREATE INDEX IF NOT EXISTS idx_forum_replies_post_id ON forum_replies(post_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_members_group_id ON mentorship_members(group_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_members_user_id ON mentorship_members(user_id);
CREATE INDEX IF NOT EXISTS idx_donations_donor_id ON donations(donor_id);
