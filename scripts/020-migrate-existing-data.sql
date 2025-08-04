-- Create default projects for existing teams and migrate data
INSERT INTO film_projects (team_id, name, slug, description, aesthetic_instructions)
SELECT 
    t.id,
    'Default Project',
    'default-project-' || t.id,
    'Default film project created during migration',
    'Cinematic, professional film storyboard style, detailed, high quality'
FROM teams t
WHERE NOT EXISTS (SELECT 1 FROM film_projects fp WHERE fp.team_id = t.id);

-- Update characters to belong to default projects
UPDATE characters 
SET project_id = (
    SELECT fp.id 
    FROM film_projects fp 
    WHERE fp.team_id = characters.team_id 
    LIMIT 1
)
WHERE project_id IS NULL;

-- Update scenes to belong to default projects
UPDATE scenes 
SET project_id = (
    SELECT fp.id 
    FROM film_projects fp 
    WHERE fp.team_id = scenes.team_id 
    LIMIT 1
)
WHERE project_id IS NULL;
