-- Create film_settings table for global project configuration
CREATE TABLE IF NOT EXISTS film_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_name VARCHAR(255) NOT NULL DEFAULT 'Untitled Film Project',
  aesthetic_instructions TEXT NOT NULL DEFAULT '',
  visual_style TEXT,
  color_palette TEXT,
  mood TEXT,
  genre VARCHAR(100),
  time_period VARCHAR(100),
  additional_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default settings
INSERT INTO film_settings (project_name, aesthetic_instructions) 
VALUES (
  'My Film Project',
  'Cinematic, professional film storyboard style, detailed, high quality'
) ON CONFLICT DO NOTHING;
