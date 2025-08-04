-- Fix scene number constraint to be per project
ALTER TABLE scenes DROP CONSTRAINT IF EXISTS scenes_team_scene_number_unique;
ALTER TABLE scenes DROP CONSTRAINT IF EXISTS scenes_scene_number_key;

-- Add new constraint for project-scoped scene numbers
ALTER TABLE scenes ADD CONSTRAINT scenes_project_scene_number_unique UNIQUE (project_id, scene_number);
