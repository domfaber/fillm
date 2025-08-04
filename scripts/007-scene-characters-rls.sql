/*
  Purpose: Allow authenticated members of a team to
           read, add, and remove rows in `scene_characters`.

  The rule checks that the user is a joined member of the team
  that owns the referenced scene.
*/

/* 1️⃣  Safety ‒ ensure RLS is ON for the table */
ALTER TABLE scene_characters ENABLE ROW LEVEL SECURITY;

/* 2️⃣  One policy to rule them all (SELECT, INSERT, UPDATE, DELETE) */
CREATE POLICY "Users can manage scene_characters for their teams"
    ON scene_characters
    FOR ALL                       -- applies to SELECT, INSERT, UPDATE, DELETE
    USING (                       -- row-level condition
      EXISTS (
        SELECT 1
        FROM scenes
        JOIN team_members
          ON team_members.team_id = scenes.team_id
        WHERE scenes.id = scene_characters.scene_id
          AND team_members.user_id = auth.uid()
          AND team_members.joined_at IS NOT NULL
      )
    )
    WITH CHECK (true);            -- same test for INSERT / UPDATE
