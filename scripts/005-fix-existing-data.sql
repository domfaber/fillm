-- This script fixes existing data to work with the new team-based structure

-- First, ensure we have at least one team for existing data
DO $$
DECLARE
    default_team_id UUID;
    first_user_id UUID;
BEGIN
    -- Check if we have any teams
    SELECT id INTO default_team_id FROM teams LIMIT 1;
    
    -- If no teams exist, create a default one
    IF default_team_id IS NULL THEN
        -- Get the first user (if any)
        SELECT id INTO first_user_id FROM auth.users LIMIT 1;
        
        -- Create a default team
        INSERT INTO teams (name, slug, owner_id, credits)
        VALUES ('Default Team', 'default-team', COALESCE(first_user_id, gen_random_uuid()), 100)
        RETURNING id INTO default_team_id;
        
        -- Add the owner as a team member if we have a user
        IF first_user_id IS NOT NULL THEN
            INSERT INTO team_members (team_id, user_id, role, joined_at)
            VALUES (default_team_id, first_user_id, 'owner', NOW());
        END IF;
    END IF;
    
    -- Update any existing records without team_id
    UPDATE characters SET team_id = default_team_id WHERE team_id IS NULL;
    UPDATE scenes SET team_id = default_team_id WHERE team_id IS NULL;
    UPDATE film_settings SET team_id = default_team_id WHERE team_id IS NULL;
    
    -- Create default film settings if none exist
    INSERT INTO film_settings (project_name, aesthetic_instructions, team_id)
    SELECT 'My Film Project', 'Cinematic, professional film storyboard style, detailed, high quality', default_team_id
    WHERE NOT EXISTS (SELECT 1 FROM film_settings WHERE team_id = default_team_id);
    
END $$;
