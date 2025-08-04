-- Add team_id to film_settings table
ALTER TABLE film_settings ADD COLUMN IF NOT EXISTS team_id UUID;

-- Create teams table if it doesn't exist
CREATE TABLE IF NOT EXISTS teams (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  credits INTEGER DEFAULT 100,
  stripe_customer_id VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create team_members table if it doesn't exist
CREATE TABLE IF NOT EXISTS team_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role VARCHAR(50) DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  joined_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(team_id, user_id)
);

-- Create usage_logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS usage_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  action VARCHAR(100) NOT NULL,
  credits_used INTEGER NOT NULL DEFAULT 1,
  resource_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create billing_transactions table if it doesn't exist
CREATE TABLE IF NOT EXISTS billing_transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  stripe_payment_intent_id VARCHAR(255),
  amount INTEGER NOT NULL,
  credits_purchased INTEGER NOT NULL,
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Add team_id to existing tables
ALTER TABLE characters ADD COLUMN IF NOT EXISTS team_id UUID;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS team_id UUID;

-- Add foreign key constraints
ALTER TABLE characters ADD CONSTRAINT IF NOT EXISTS fk_characters_team_id 
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;
ALTER TABLE scenes ADD CONSTRAINT IF NOT EXISTS fk_scenes_team_id 
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;
ALTER TABLE film_settings ADD CONSTRAINT IF NOT EXISTS fk_film_settings_team_id 
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;

-- Fix scene number constraint to be per team
DO $$
BEGIN
  IF EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = 'scenes_scene_number_key'
  ) THEN
    ALTER TABLE scenes
      DROP CONSTRAINT scenes_scene_number_key;
  END IF;
END $$;

ALTER TABLE scenes
  ADD CONSTRAINT scenes_team_scene_number_unique UNIQUE (team_id, scene_number);

-- Enable RLS
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE scene_characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE film_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view teams they belong to" ON teams
  FOR SELECT USING (
    id IN (
      SELECT team_id FROM team_members 
      WHERE user_id = auth.uid() AND joined_at IS NOT NULL
    )
  );

CREATE POLICY "Users can view characters from their teams" ON characters
  FOR ALL USING (
    team_id IN (
      SELECT team_id FROM team_members 
      WHERE user_id = auth.uid() AND joined_at IS NOT NULL
    )
  );

CREATE POLICY "Users can view scenes from their teams" ON scenes
  FOR ALL USING (
    team_id IN (
      SELECT team_id FROM team_members 
      WHERE user_id = auth.uid() AND joined_at IS NOT NULL
    )
  );

CREATE POLICY "Users can manage scene_characters for their teams" ON scene_characters
  FOR ALL USING (
    EXISTS (
      SELECT 1
      FROM scenes
      JOIN team_members ON team_members.team_id = scenes.team_id
      WHERE scenes.id = scene_characters.scene_id
        AND team_members.user_id = auth.uid()
        AND team_members.joined_at IS NOT NULL
    )
  );

CREATE POLICY "Users can view film settings from their teams" ON film_settings
  FOR ALL USING (
    team_id IN (
      SELECT team_id FROM team_members 
      WHERE user_id = auth.uid() AND joined_at IS NOT NULL
    )
  );
