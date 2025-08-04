-- Create characters table
CREATE TABLE IF NOT EXISTS characters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  reference_image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create scenes table
CREATE TABLE IF NOT EXISTS scenes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  scene_number INTEGER NOT NULL UNIQUE CHECK (scene_number >= 1 AND scene_number <= 100),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  concept_image_url TEXT,
  duration_estimate INTEGER DEFAULT 0, -- in seconds
  location VARCHAR(255),
  time_of_day VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create scene_characters junction table for many-to-many relationship
CREATE TABLE IF NOT EXISTS scene_characters (
  scene_id UUID REFERENCES scenes(id) ON DELETE CASCADE,
  character_id UUID REFERENCES characters(id) ON DELETE CASCADE,
  PRIMARY KEY (scene_id, character_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_scenes_scene_number ON scenes(scene_number);
CREATE INDEX IF NOT EXISTS idx_characters_name ON characters(name);
CREATE INDEX IF NOT EXISTS idx_scene_characters_scene_id ON scene_characters(scene_id);
CREATE INDEX IF NOT EXISTS idx_scene_characters_character_id ON scene_characters(character_id);
