-- Fix scene number constraint to be per team
-- Drop the old global unique constraint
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

-- Create a new UNIQUE constraint scoped to each team
ALTER TABLE scenes
  ADD CONSTRAINT scenes_team_scene_number_unique UNIQUE (team_id, scene_number);
