-- Create film_projects table
CREATE TABLE IF NOT EXISTS film_projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  description TEXT,
  genre VARCHAR(100),
  time_period VARCHAR(100),
  visual_style TEXT,
  color_palette TEXT,
  mood TEXT,
  aesthetic_instructions TEXT DEFAULT 'Cinematic, professional film storyboard style, detailed, high quality',
  additional_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(team_id, slug)
);

-- Add project_id to existing tables
ALTER TABLE characters ADD COLUMN IF NOT EXISTS project_id UUID;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS project_id UUID;

-- Add foreign key constraints
ALTER TABLE characters ADD CONSTRAINT IF NOT EXISTS fk_characters_project_id 
    FOREIGN KEY (project_id) REFERENCES film_projects(id) ON DELETE CASCADE;
ALTER TABLE scenes ADD CONSTRAINT IF NOT EXISTS fk_scenes_project_id 
    FOREIGN KEY (project_id) REFERENCES film_projects(id) ON DELETE CASCADE;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_film_projects_team_id ON film_projects(team_id);
CREATE INDEX IF NOT EXISTS idx_characters_project_id ON characters(project_id);
CREATE INDEX IF NOT EXISTS idx_scenes_project_id ON scenes(project_id);

-- Enable RLS for film_projects
ALTER TABLE film_projects ENABLE ROW LEVEL SECURITY;

-- RLS Policy for film_projects
CREATE POLICY "Users can view film projects from their teams" ON film_projects
  FOR ALL USING (
    team_id IN (
      SELECT team_id FROM team_members 
      WHERE user_id = auth.uid() AND joined_at IS NOT NULL
    )
  );

-- Update existing RLS policies to include project_id
DROP POLICY IF EXISTS "Users can view characters from their teams" ON characters;
CREATE POLICY "Users can view characters from their teams" ON characters
  FOR ALL USING (
    project_id IN (
      SELECT fp.id FROM film_projects fp
      JOIN team_members tm ON tm.team_id = fp.team_id
      WHERE tm.user_id = auth.uid() AND tm.joined_at IS NOT NULL
    )
  );

DROP POLICY IF EXISTS "Users can view scenes from their teams" ON scenes;
CREATE POLICY "Users can view scenes from their teams" ON scenes
  FOR ALL USING (
    project_id IN (
      SELECT fp.id FROM film_projects fp
      JOIN team_members tm ON tm.team_id = fp.team_id
      WHERE tm.user_id = auth.uid() AND tm.joined_at IS NOT NULL
    )
  );

-- Fix scene number constraint to be per project
DO $$
BEGIN
  IF EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = 'scenes_team_scene_number_unique'
  ) THEN
    ALTER TABLE scenes
      DROP CONSTRAINT scenes_team_scene_number_unique;
  END IF;
END $$;

ALTER TABLE scenes
  ADD CONSTRAINT scenes_project_scene_number_unique UNIQUE (project_id, scene_number);
