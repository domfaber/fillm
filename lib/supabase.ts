import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type FilmProject = {
  id: string
  team_id: string
  name: string
  slug: string
  description?: string
  genre?: string
  time_period?: string
  visual_style?: string
  color_palette?: string
  mood?: string
  aesthetic_instructions: string
  additional_notes?: string
  aspect_ratio: "16:9" | "9:16" | "4:3"
  created_at: string
  updated_at: string
}

export type Character = {
  id: string
  name: string
  description: string
  reference_image_url?: string
  team_id: string
  project_id: string
  created_at: string
  updated_at: string
}

export type Scene = {
  id: string
  scene_number: number
  title: string
  description: string
  concept_image_url?: string
  duration_estimate: number
  location?: string
  time_of_day?: string
  team_id: string
  project_id: string
  created_at: string
  updated_at: string
  characters?: Character[]
}

// Keep FilmSettings for backward compatibility
export type FilmSettings = FilmProject
