-- 1. Add team_id column to scenes table (no-op if it already exists)
ALTER TABLE scenes
  ADD COLUMN IF NOT EXISTS team_id UUID;

-- 2. Make the combination (team_id, scene_number) unique
--    First drop the old global unique constraint if it exists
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

-- 3. Create a new UNIQUE constraint scoped to each team
ALTER TABLE scenes
  ADD CONSTRAINT scenes_team_scene_number_unique UNIQUE (team_id, scene_number);

-- 4. If you already have scenes but no team_id, put them in the first team
DO $$
DECLARE
  default_team UUID;
BEGIN
  SELECT id INTO default_team FROM teams LIMIT 1;
  IF default_team IS NOT NULL THEN
    UPDATE scenes
      SET team_id = default_team
      WHERE team_id IS NULL;
  END IF;
END $$;
