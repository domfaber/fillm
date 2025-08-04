-- Step 1: Create film_projects table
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

-- Step 2: Add project_id columns to existing tables
ALTER TABLE characters ADD COLUMN IF NOT EXISTS project_id UUID;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS project_id UUID;

-- Step 3: Create indexes
CREATE INDEX IF NOT EXISTS idx_film_projects_team_id ON film_projects(team_id);
CREATE INDEX IF NOT EXISTS idx_characters_project_id ON characters(project_id);
CREATE INDEX IF NOT EXISTS idx_scenes_project_id ON scenes(project_id);

-- Step 4: Enable RLS for film_projects
ALTER TABLE film_projects ENABLE ROW LEVEL SECURITY;
