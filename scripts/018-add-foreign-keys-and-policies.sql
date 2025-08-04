-- Add foreign key constraints
ALTER TABLE characters ADD CONSTRAINT fk_characters_project_id 
    FOREIGN KEY (project_id) REFERENCES film_projects(id) ON DELETE CASCADE;
ALTER TABLE scenes ADD CONSTRAINT fk_scenes_project_id 
    FOREIGN KEY (project_id) REFERENCES film_projects(id) ON DELETE CASCADE;

-- Create RLS Policy for film_projects
CREATE POLICY "Users can view film projects from their teams" ON film_projects
  FOR ALL USING (
    team_id IN (
      SELECT team_id FROM team_members 
      WHERE user_id = auth.uid() AND joined_at IS NOT NULL
    )
  );

-- Update existing RLS policies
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
