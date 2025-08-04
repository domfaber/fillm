"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Film, Plus, Clapperboard } from "lucide-react"
import { supabase, type FilmProject } from "@/lib/supabase"
import { useAuth } from "@/components/auth/auth-provider"
import { useToast } from "@/hooks/use-toast"

interface ProjectSidebarProps {
  currentProject: FilmProject | null
  onProjectChange: (project: FilmProject) => void
}

export function ProjectSidebar({ currentProject, onProjectChange }: ProjectSidebarProps) {
  const [projects, setProjects] = useState<FilmProject[]>([])
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    genre: "",
    time_period: "",
    visual_style: "",
    color_palette: "",
    mood: "",
    aspect_ratio: "16:9" as "16:9" | "9:16" | "4:3",
  })
  const [loading, setLoading] = useState(false)
  const { currentTeam } = useAuth()
  const { toast } = useToast()
  const [isMissingTable, setIsMissingTable] = useState(false)

  useEffect(() => {
    if (currentTeam) {
      fetchProjects()
    }
  }, [currentTeam])

  const fetchProjects = async () => {
    if (!currentTeam) return

    try {
      const { data, error } = await supabase
        .from("film_projects")
        .select("*")
        .eq("team_id", currentTeam.id)
        .order("created_at", { ascending: false })

      if (error && (error.message ?? "").length > 0) {
        if (error.code === "42P01" || error.message?.includes("film_projects")) {
          console.warn("film_projects table missing. Run migrations 017-021.")
          setIsMissingTable(true)
          setProjects([])
          return
        }

        console.error("Error fetching projects:", error)
        toast({
          title: "Error",
          description: "Failed to fetch projects",
          variant: "destructive",
        })
        return
      }

      setProjects(data || [])
      setIsMissingTable(false)

      if (!currentProject && data && data.length > 0) {
        onProjectChange(data[0])
      }
    } catch (err: any) {
      if (err?.code === "42P01" || err?.message?.includes("film_projects")) {
        console.warn("film_projects table missing, showing empty sidebar.")
        setProjects([])
        setIsMissingTable(true)
        return
      }
      console.error("Error in fetchProjects:", err)
      toast({
        title: "Error",
        description: "Failed to fetch projects",
        variant: "destructive",
      })
    }
  }

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .substring(0, 50)
  }

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!currentTeam) {
      toast({
        title: "Error",
        description: "No team selected",
        variant: "destructive",
      })
      return
    }

    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Project name is required",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const slug = generateSlug(formData.name)

      const { error: insertError } = await supabase.from("film_projects").insert({
        team_id: currentTeam.id,
        name: formData.name.trim(),
        slug,
        description: formData.description.trim() || null,
        genre: formData.genre || null,
        time_period: formData.time_period || null,
        visual_style: formData.visual_style.trim() || null,
        color_palette: formData.color_palette.trim() || null,
        mood: formData.mood || null,
        aspect_ratio: formData.aspect_ratio,
        aesthetic_instructions: "Cinematic, professional film storyboard style, detailed, high quality",
      })

      if (insertError && (insertError.message ?? "").length > 0) {
        throw insertError
      }

      setFormData({
        name: "",
        description: "",
        genre: "",
        time_period: "",
        visual_style: "",
        color_palette: "",
        mood: "",
        aspect_ratio: "16:9",
      })
      setIsCreateDialogOpen(false)

      await fetchProjects()

      toast({
        title: "Success",
        description: "Film project created successfully",
      })
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.message || "Failed to create project",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getAspectRatioLabel = (ratio: string) => {
    switch (ratio) {
      case "16:9":
        return "16:9 (Widescreen)"
      case "9:16":
        return "9:16 (Portrait)"
      case "4:3":
        return "4:3 (Traditional)"
      default:
        return ratio
    }
  }

  if (!currentTeam) {
    return (
      <div className="w-64 border-r bg-muted/10 flex items-center justify-center">
        <p className="text-sm text-muted-foreground">No team selected</p>
      </div>
    )
  }

  return (
    <div className="w-64 border-r bg-muted/10 flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center gap-2 mb-4">
          <Film className="w-6 h-6" />
          <span className="font-semibold">Film Projects</span>
        </div>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Film Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <Label htmlFor="name">Project Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Sunset Boulevard, Mystery Thriller"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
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
                <Select
                  value={formData.aspect_ratio}
                  onValueChange={(value) =>
                    setFormData({ ...formData, aspect_ratio: value as "16:9" | "9:16" | "4:3" })
                  }
                >
                  <SelectTrigger className="text-foreground bg-background">
                    <SelectValue placeholder="Select aspect ratio" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="16:9">16:9 (Widescreen)</SelectItem>
                    <SelectItem value="9:16">9:16 (Portrait)</SelectItem>
                    <SelectItem value="4:3">4:3 (Traditional)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                  <Label htmlFor="mood">Mood</Label>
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
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? "Creating..." : "Create Project"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)} disabled={loading}>
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Projects List */}
      <div className="flex-1 overflow-y-auto p-2">
        {isMissingTable && (
          <div className="mb-4 p-3 text-xs rounded bg-yellow-100 text-yellow-900 dark:bg-yellow-900/30 dark:text-yellow-200">
            Project support isn't enabled yet. Run migrations <code>017-021</code> and reload.
          </div>
        )}

        {projects.length === 0 ? (
          <div className="text-center py-8">
            <Clapperboard className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No projects yet</p>
            <p className="text-xs text-muted-foreground">Create your first film project</p>
          </div>
        ) : (
          projects.map((project) => (
            <Card
              key={project.id}
              className={`mb-2 cursor-pointer transition-colors ${
                currentProject?.id === project.id ? "bg-primary/10 border-primary" : "hover:bg-muted/50"
              }`}
              onClick={() => onProjectChange(project)}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Clapperboard className="w-4 h-4" />
                  <span className="font-medium text-sm truncate">{project.name}</span>
                </div>
                {project.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{project.description}</p>
                )}
                <div className="flex gap-1 flex-wrap">
                  <span className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">
                    {project.aspect_ratio || "16:9"}
                  </span>
                  {project.genre && <span className="text-xs bg-muted px-1.5 py-0.5 rounded">{project.genre}</span>}
                  {project.mood && <span className="text-xs bg-muted px-1.5 py-0.5 rounded">{project.mood}</span>}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
