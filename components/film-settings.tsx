"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Save, Settings, Palette, Camera } from "lucide-react"
import { supabase, type FilmSettings } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth/auth-provider"

export function FilmSettingsComponent() {
  const [settings, setSettings] = useState<FilmSettings | null>(null)
  const [formData, setFormData] = useState({
    project_name: "",
    aesthetic_instructions: "",
    visual_style: "",
    color_palette: "",
    mood: "",
    genre: "",
    time_period: "",
    additional_notes: "",
  })
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()
  const { currentTeam } = useAuth()

  useEffect(() => {
    if (currentTeam) {
      fetchSettings()
    }
  }, [currentTeam])

  const fetchSettings = async () => {
    if (!currentTeam) return

    console.log("Fetching film settings for team:", currentTeam.id)

    const { data, error } = await supabase
      .from("film_settings")
      .select("*")
      .eq("team_id", currentTeam.id)
      .limit(1)
      .single()

    if (error && error.code !== "PGRST116") {
      // PGRST116 is "not found" error
      console.error("Error fetching film settings:", error)
      toast({
        title: "Error",
        description: "Failed to fetch film settings",
        variant: "destructive",
      })
      return
    }

    if (data) {
      console.log("Film settings loaded:", data)
      setSettings(data)
      setFormData({
        project_name: data.project_name,
        aesthetic_instructions: data.aesthetic_instructions,
        visual_style: data.visual_style || "",
        color_palette: data.color_palette || "",
        mood: data.mood || "",
        genre: data.genre || "",
        time_period: data.time_period || "",
        additional_notes: data.additional_notes || "",
      })
    } else {
      console.log("No film settings found, will create default")
      // Set default values
      setFormData({
        project_name: "My Film Project",
        aesthetic_instructions: "Cinematic, professional film storyboard style, detailed, high quality",
        visual_style: "",
        color_palette: "",
        mood: "",
        genre: "",
        time_period: "",
        additional_notes: "",
      })
    }
  }

  const handleSave = async () => {
    if (!currentTeam) {
      toast({
        title: "Error",
        description: "No team selected",
        variant: "destructive",
      })
      return
    }

    setIsSaving(true)
    try {
      if (settings) {
        // Update existing settings
        const { error } = await supabase
          .from("film_settings")
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq("id", settings.id)
          .eq("team_id", currentTeam.id)

        if (error) throw error
      } else {
        // Create new settings
        const { error } = await supabase.from("film_settings").insert({
          ...formData,
          team_id: currentTeam.id,
        })

        if (error) throw error
      }

      toast({
        title: "Success",
        description: "Film settings saved successfully",
      })

      fetchSettings()
    } catch (error: any) {
      console.error("Error saving film settings:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save film settings",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (!currentTeam) {
    return (
      <div className="text-center py-12">
        <Settings className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">No Team Selected</h3>
        <p className="text-muted-foreground">Please select a team to manage film settings</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-8 h-8" />
        <div>
          <h1 className="text-3xl font-bold">Film Settings</h1>
          <p className="text-muted-foreground">Configure global aesthetics and style for consistent image generation</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Project Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="project_name">Project Name</Label>
              <Input
                id="project_name"
                placeholder="Enter your film project name"
                value={formData.project_name}
                onChange={(e) => setFormData({ ...formData, project_name: e.target.value })}
                className="text-foreground bg-background"
              />
            </div>

            <div>
              <Label htmlFor="genre">Genre</Label>
              <Select value={formData.genre} onValueChange={(value) => setFormData({ ...formData, genre: value })}>
                <SelectTrigger className="text-foreground bg-background">
                  <SelectValue placeholder="Select genre" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="action">Action</SelectItem>
                  <SelectItem value="adventure">Adventure</SelectItem>
                  <SelectItem value="comedy">Comedy</SelectItem>
                  <SelectItem value="drama">Drama</SelectItem>
                  <SelectItem value="fantasy">Fantasy</SelectItem>
                  <SelectItem value="horror">Horror</SelectItem>
                  <SelectItem value="mystery">Mystery</SelectItem>
                  <SelectItem value="romance">Romance</SelectItem>
                  <SelectItem value="sci-fi">Sci-Fi</SelectItem>
                  <SelectItem value="thriller">Thriller</SelectItem>
                  <SelectItem value="western">Western</SelectItem>
                  <SelectItem value="documentary">Documentary</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="time_period">Time Period</Label>
              <Select
                value={formData.time_period}
                onValueChange={(value) => setFormData({ ...formData, time_period: value })}
              >
                <SelectTrigger className="text-foreground bg-background">
                  <SelectValue placeholder="Select time period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="prehistoric">Prehistoric</SelectItem>
                  <SelectItem value="ancient">Ancient Times</SelectItem>
                  <SelectItem value="medieval">Medieval</SelectItem>
                  <SelectItem value="renaissance">Renaissance</SelectItem>
                  <SelectItem value="18th-century">18th Century</SelectItem>
                  <SelectItem value="19th-century">19th Century</SelectItem>
                  <SelectItem value="early-20th">Early 20th Century</SelectItem>
                  <SelectItem value="1920s">1920s</SelectItem>
                  <SelectItem value="1930s">1930s</SelectItem>
                  <SelectItem value="1940s">1940s</SelectItem>
                  <SelectItem value="1950s">1950s</SelectItem>
                  <SelectItem value="1960s">1960s</SelectItem>
                  <SelectItem value="1970s">1970s</SelectItem>
                  <SelectItem value="1980s">1980s</SelectItem>
                  <SelectItem value="1990s">1990s</SelectItem>
                  <SelectItem value="2000s">2000s</SelectItem>
                  <SelectItem value="present">Present Day</SelectItem>
                  <SelectItem value="near-future">Near Future</SelectItem>
                  <SelectItem value="far-future">Far Future</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Visual Style */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Visual Style
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="visual_style">Visual Style</Label>
              <Input
                id="visual_style"
                placeholder="e.g., Film noir, Cyberpunk, Minimalist, Baroque"
                value={formData.visual_style}
                onChange={(e) => setFormData({ ...formData, visual_style: e.target.value })}
                className="text-foreground bg-background"
              />
            </div>

            <div>
              <Label htmlFor="color_palette">Color Palette</Label>
              <Input
                id="color_palette"
                placeholder="e.g., Warm earth tones, Cool blues and grays, Vibrant neon"
                value={formData.color_palette}
                onChange={(e) => setFormData({ ...formData, color_palette: e.target.value })}
                className="text-foreground bg-background"
              />
            </div>

            <div>
              <Label htmlFor="mood">Overall Mood</Label>
              <Select value={formData.mood} onValueChange={(value) => setFormData({ ...formData, mood: value })}>
                <SelectTrigger className="text-foreground bg-background">
                  <SelectValue placeholder="Select mood" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bright-optimistic">Bright & Optimistic</SelectItem>
                  <SelectItem value="dark-moody">Dark & Moody</SelectItem>
                  <SelectItem value="mysterious">Mysterious</SelectItem>
                  <SelectItem value="romantic">Romantic</SelectItem>
                  <SelectItem value="tense-suspenseful">Tense & Suspenseful</SelectItem>
                  <SelectItem value="whimsical">Whimsical</SelectItem>
                  <SelectItem value="gritty-realistic">Gritty & Realistic</SelectItem>
                  <SelectItem value="dreamy-surreal">Dreamy & Surreal</SelectItem>
                  <SelectItem value="epic-heroic">Epic & Heroic</SelectItem>
                  <SelectItem value="intimate-personal">Intimate & Personal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Aesthetic Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Global Aesthetic Instructions</CardTitle>
          <p className="text-sm text-muted-foreground">
            These instructions will be included in every AI image generation prompt to maintain visual consistency
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="aesthetic_instructions">Main Instructions</Label>
            <Textarea
              id="aesthetic_instructions"
              placeholder="e.g., Cinematic lighting, shallow depth of field, professional cinematography, muted color grading, film grain texture"
              value={formData.aesthetic_instructions}
              onChange={(e) => setFormData({ ...formData, aesthetic_instructions: e.target.value })}
              rows={4}
              className="text-foreground bg-background"
            />
            <p className="text-xs text-muted-foreground mt-1">
              These instructions define the core visual style for all generated images
            </p>
          </div>

          <div>
            <Label htmlFor="additional_notes">Additional Notes</Label>
            <Textarea
              id="additional_notes"
              placeholder="Any additional style notes, technical requirements, or creative direction"
              value={formData.additional_notes}
              onChange={(e) => setFormData({ ...formData, additional_notes: e.target.value })}
              rows={3}
              className="text-foreground bg-background"
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving} size="lg">
          <Save className="w-4 h-4 mr-2" />
          {isSaving ? "Saving..." : "Save Settings"}
        </Button>
      </div>
    </div>
  )
}
