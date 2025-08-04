-- Create team for existing user and migrate data
DO $$
DECLARE
    default_team_id UUID;
    existing_user_id UUID;
BEGIN
    -- Get your existing user ID (replace with your actual user ID if known)
    SELECT id INTO existing_user_id FROM auth.users LIMIT 1;
    
    -- If we have a user, create their team
    IF existing_user_id IS NOT NULL THEN
        -- Check if user already has a team
        IF NOT EXISTS (SELECT 1 FROM team_members WHERE user_id = existing_user_id) THEN
            -- Create a team for the existing user
            INSERT INTO teams (name, slug, owner_id, credits)
            VALUES ('My Film Studio', 'my-film-studio', existing_user_id, 100)
            RETURNING id INTO default_team_id;
            
            -- Add the user as team owner
            INSERT INTO team_members (team_id, user_id, role, joined_at)
            VALUES (default_team_id, existing_user_id, 'owner', NOW());
            
            -- Migrate existing data to this team
            UPDATE characters SET team_id = default_team_id WHERE team_id IS NULL;
            UPDATE scenes SET team_id = default_team_id WHERE team_id IS NULL;
            UPDATE film_settings SET team_id = default_team_id WHERE team_id IS NULL;
            
            RAISE NOTICE 'Created team % for user %', default_team_id, existing_user_id;
        END IF;
    END IF;
END $$;
