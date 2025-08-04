-- Add aspect_ratio column to film_projects table
ALTER TABLE film_projects ADD COLUMN IF NOT EXISTS aspect_ratio VARCHAR(10) DEFAULT '16:9' CHECK (aspect_ratio IN ('16:9', '9:16', '4:3'));

-- Update existing projects to have default aspect ratio
UPDATE film_projects SET aspect_ratio = '16:9' WHERE aspect_ratio IS NULL;
