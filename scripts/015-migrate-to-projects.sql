-- Migrate existing data to use projects
DO $$
DECLARE
    team_record RECORD;
    default_project_id UUID;
BEGIN
    -- For each team, create a default project and migrate data
    FOR team_record IN SELECT id, name FROM teams LOOP
        -- Create default project for this team
        INSERT INTO film_projects (team_id, name, slug, description, aesthetic_instructions)
        VALUES (
            team_record.id,
            'Default Project',
            'default-project',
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
        
        -- Migrate film_settings to the project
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
        
    END LOOP;
END $$;
