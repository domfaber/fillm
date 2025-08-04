-- Create default team and migrate existing data
DO $$
DECLARE
    default_team_id UUID;
    first_user_id UUID;
BEGIN
    -- Get the first user (if any)
    SELECT id INTO first_user_id FROM auth.users LIMIT 1;
    
    -- If we have a user but no teams, create a default team
    IF first_user_id IS NOT NULL THEN
        -- Check if user already has teams
        IF NOT EXISTS (SELECT 1 FROM team_members WHERE user_id = first_user_id) THEN
            -- Create a default team
            INSERT INTO teams (name, slug, owner_id, credits)
            VALUES ('My Film Studio', 'my-film-studio', first_user_id, 100)
            RETURNING id INTO default_team_id;
            
            -- Add the owner as a team member
            INSERT INTO team_members (team_id, user_id, role, joined_at)
            VALUES (default_team_id, first_user_id, 'owner', NOW());
        ELSE
            -- Get existing team
            SELECT team_id INTO default_team_id 
            FROM team_members 
            WHERE user_id = first_user_id 
            LIMIT 1;
        END IF;
    ELSE
        -- No users exist, create a placeholder team for when first user signs up
        INSERT INTO teams (name, slug, owner_id, credits)
        VALUES ('Default Studio', 'default-studio', gen_random_uuid(), 100)
        RETURNING id INTO default_team_id;
    END IF;
    
    -- Update any existing records without team_id
    UPDATE characters SET team_id = default_team_id WHERE team_id IS NULL;
    UPDATE scenes SET team_id = default_team_id WHERE team_id IS NULL;
    UPDATE film_settings SET team_id = default_team_id WHERE team_id IS NULL;
    
    -- If no film settings exist, create default ones
    IF NOT EXISTS (SELECT 1 FROM film_settings WHERE team_id = default_team_id) THEN
        INSERT INTO film_settings (project_name, aesthetic_instructions, team_id)
        VALUES ('My Film Project', 'Cinematic, professional film storyboard style, detailed, high quality', default_team_id);
    END IF;
END $$;
