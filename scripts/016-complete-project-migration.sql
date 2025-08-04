-- Complete migration to add film projects support
-- This combines scripts 014 and 015 into one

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

-- Step 3: Add foreign key constraints
ALTER TABLE characters ADD CONSTRAINT IF NOT EXISTS fk_characters_project_id 
    FOREIGN KEY (project_id) REFERENCES film_projects(id) ON DELETE CASCADE;
ALTER TABLE scenes ADD CONSTRAINT IF NOT EXISTS fk_scenes_project_id 
    FOREIGN KEY (project_id) REFERENCES film_projects(id) ON DELETE CASCADE;

-- Step 4: Create indexes
CREATE INDEX IF NOT EXISTS idx_film_projects_team_id ON film_projects(team_id);
CREATE INDEX IF NOT EXISTS idx_characters_project_id ON characters(project_id);
CREATE INDEX IF NOT EXISTS idx_scenes_project_id ON scenes(project_id);

-- Step 5: Enable RLS for film_projects
ALTER TABLE film_projects ENABLE ROW LEVEL SECURITY;

-- Step 6: Create RLS Policy for film_projects
DROP POLICY IF EXISTS "Users can view film projects from their teams" ON film_projects;
CREATE POLICY "Users can view film projects from their teams" ON film_projects
  FOR ALL USING (
    team_id IN (
      SELECT team_id FROM team_members 
      WHERE user_id = auth.uid() AND joined_at IS NOT NULL
    )
  );

-- Step 7: Update existing RLS policies to include project_id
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

-- Step 8: Fix scene number constraint to be per project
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

-- Step 9: Migrate existing data to use projects
DO $$
DECLARE
    team_record RECORD;
    default_project_id UUID;
BEGIN
    -- For each team, create a default project and migrate data
    FOR team_record IN SELECT id, name FROM teams LOOP
        -- Check if this team already has projects
        IF NOT EXISTS (SELECT 1 FROM film_projects WHERE team_id = team_record.id) THEN
            -- Create default project for this team
            INSERT INTO film_projects (team_id, name, slug, description, aesthetic_instructions)
            VALUES (
                team_record.id,
                'Default Project',
                'default-project-' || team_record.id,
                'Default film project created during migration',
                'Cinematic, professional film storyboard style, detailed, high quality'
            )
            RETURNING id INTO default_project_id;
            
            -- Update characters to belong to this project
            UPDATE characters 
            SET project_id = default_project_id 
            WHERE team_id = team_record.id AND project_id IS NULL;
            
            -- Update scenes to belong to this project
            UPDATE scenes 
            SET project_id = default_project_id 
            WHERE team_id = team_record.id AND project_id IS NULL;
            
            -- Migrate film_settings to the project if they exist
            UPDATE film_projects 
            SET 
                aesthetic_instructions = COALESCE((
                    SELECT aesthetic_instructions 
                    FROM film_settings 
                    WHERE team_id = team_record.id 
                    LIMIT 1
                ), aesthetic_instructions),
                visual_style = (
                    SELECT visual_style 
                    FROM film_settings 
                    WHERE team_id = team_record.id 
                    LIMIT 1
                ),
                color_palette = (
                    SELECT color_palette 
                    FROM film_settings 
                    WHERE team_id = team_record.id 
                    LIMIT 1
                ),
                mood = (
                    SELECT mood 
                    FROM film_settings 
                    WHERE team_id = team_record.id 
                    LIMIT 1
                ),
                genre = (
                    SELECT genre 
                    FROM film_settings 
                    WHERE team_id = team_record.id 
                    LIMIT 1
                ),
                time_period = (
                    SELECT time_period 
                    FROM film_settings 
                    WHERE team_id = team_record.id 
                    LIMIT 1
                ),
                additional_notes = (
                    SELECT additional_notes 
                    FROM film_settings 
                    WHERE team_id = team_record.id 
                    LIMIT 1
                )
            WHERE id = default_project_id;
        END IF;
    END LOOP;
END $$;
