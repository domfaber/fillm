"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Save, Settings, Palette, Camera } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import { useProject } from "@/components/project-provider"

export function ProjectSettingsComponent() {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    aspect_ratio: "16:9" as "16:9" | "9:16" | "4:3",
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
  const { currentProject, refreshProjects } = useProject()

  useEffect(() => {
    if (currentProject) {
      setFormData({
        name: currentProject.name,
        description: currentProject.description || "",
        aspect_ratio: currentProject.aspect_ratio || "16:9",
        aesthetic_instructions: currentProject.aesthetic_instructions,
        visual_style: currentProject.visual_style || "",
        color_palette: currentProject.color_palette || "",
        mood: currentProject.mood || "",
        genre: currentProject.genre || "",
        time_period: currentProject.time_period || "",
        additional_notes: currentProject.additional_notes || "",
      })
    }
  }, [currentProject])

  const handleSave = async () => {
    if (!currentProject) {
      toast({
        title: "Error",
        description: "No project selected",
        variant: "destructive",
      })
      return
    }

    setIsSaving(true)
    try {
      const { error } = await supabase
        .from("film_projects")
        .update({
          ...formData,
          updated_at: new Date().toISOString(),
        })
        .eq("id", currentProject.id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Project settings saved successfully",
      })

      await refreshProjects()
    } catch (error: any) {
      console.error("Error saving project settings:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save project settings",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const getAspectRatioPreview = (ratio: string) => {
    const baseClasses =
      "border-2 border-dashed border-muted-foreground/30 bg-muted/20 flex items-center justify-center text-xs text-muted-foreground"

    switch (ratio) {
      case "16:9":
        return <div className={`${baseClasses} aspect-video w-24`}>16:9</div>
      case "9:16":
        return <div className={`${baseClasses} aspect-[9/16] w-16`}>9:16</div>
      case "4:3":
        return <div className={`${baseClasses} aspect-[4/3] w-20`}>4:3</div>
      default:
        return <div className={`${baseClasses} aspect-video w-24`}>16:9</div>
    }
  }

  if (!currentProject) {
    return (
      <div className="text-center py-12">
        <Settings className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">No Project Selected</h3>
        <p className="text-muted-foreground">Please select a project from the sidebar to manage settings</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-8 h-8" />
        <div>
          <h1 className="text-3xl font-bold">Project Settings</h1>
          <p className="text-muted-foreground">
            Configure project details and visual style for consistent image generation
          </p>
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
              <Label htmlFor="name">Project Name</Label>
              <Input
                id="name"
                placeholder="Enter your film project name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="text-foreground bg-background"
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Brief description of your film project"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="text-foreground bg-background"
              />
            </div>

            <div>
              <Label htmlFor="aspect_ratio">Aspect Ratio</Label>
              <div className="flex items-center gap-4">
                <Select
                  value={formData.aspect_ratio}
                  onValueChange={(value) =>
                    setFormData({ ...formData, aspect_ratio: value as "16:9" | "9:16" | "4:3" })
                  }
                >
                  <SelectTrigger className="text-foreground bg-background flex-1">
                    <SelectValue placeholder="Select aspect ratio" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="16:9">16:9 (Widescreen)</SelectItem>
                    <SelectItem value="9:16">9:16 (Portrait)</SelectItem>
                    <SelectItem value="4:3">4:3 (Traditional)</SelectItem>
                  </SelectContent>
                </Select>
                {getAspectRatioPreview(formData.aspect_ratio)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                This aspect ratio will be applied to all scene cards and concept images
              </p>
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
