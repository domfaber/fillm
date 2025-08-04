"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Plus, Edit, Trash2, Clock, MapPin, Sun, Users, ImageIcon } from "lucide-react"
import { supabase, type Scene, type Character } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import { SceneLightbox } from "./scene-lightbox"
import { useProject } from "@/components/project-provider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export function SceneTimeline() {
  const [scenes, setScenes] = useState<Scene[]>([])
  const [selectedScene, setSelectedScene] = useState<Scene | null>(null)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const { toast } = useToast()
  const { currentProject, loading: projectLoading } = useProject()
  const [viewMode, setViewMode] = useState<"vertical" | "horizontal">("horizontal")

  useEffect(() => {
    if (currentProject && !projectLoading) {
      fetchScenes()
    }
  }, [currentProject, projectLoading])

  const fetchScenes = async () => {
    if (!currentProject) return

    const { data: scenesData, error: scenesError } = await supabase
      .from("scenes")
      .select("*")
      .eq("project_id", currentProject.id)
      .order("scene_number")

    if (scenesError) {
      console.error("Error fetching scenes:", scenesError)
      toast({
        title: "Error",
        description: "Failed to fetch scenes",
        variant: "destructive",
      })
      return
    }

    let cumulativeTime = 0
    const scenesWithTiming = (scenesData || []).map((scene) => {
      const sceneWithTiming = {
        ...scene,
        start_time: cumulativeTime,
        end_time: cumulativeTime + scene.duration_estimate,
      }
      cumulativeTime += scene.duration_estimate
      return sceneWithTiming
    })

    const scenesWithCharacters = await Promise.all(
      scenesWithTiming.map(async (scene) => {
        const { data: sceneCharacters } = await supabase
          .from("scene_characters")
          .select(`
      character_id,
      characters (*)
    `)
          .eq("scene_id", scene.id)

        const characters = sceneCharacters?.map((sc) => sc.characters).filter(Boolean) || []

        return {
          ...scene,
          characters: characters as Character[],
        }
      }),
    )

    setScenes(scenesWithCharacters)
  }

  const openCreateScene = () => {
    setSelectedScene(null)
    setIsLightboxOpen(true)
  }

  const openEditScene = (scene: Scene) => {
    setSelectedScene(scene)
    setIsLightboxOpen(true)
  }

  const deleteScene = async (scene: Scene) => {
    if (!currentProject) return

    try {
      const { error } = await supabase.from("scenes").delete().eq("id", scene.id).eq("project_id", currentProject.id)
      if (error) throw error
      toast({ title: "Success", description: "Scene deleted successfully" })
      fetchScenes()
    } catch (error: any) {
      console.error("Error deleting scene:", error)
      toast({
        title: "Error",
        description: "Failed to delete scene",
        variant: "destructive",
      })
    }
  }

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
  }

  const formatTimecode = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    const frames = Math.floor((seconds % 1) * 24) // 24fps

    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}:${frames.toString().padStart(2, "0")}`
  }

  const getTotalDuration = () => {
    return scenes.reduce((total, scene) => total + scene.duration_estimate, 0)
  }

  const getAspectRatioClass = () => {
    if (!currentProject?.aspect_ratio) return "aspect-video"
    switch (currentProject.aspect_ratio) {
      case "16:9":
        return "aspect-video"
      case "9:16":
        return "aspect-[9/16]"
      case "4:3":
        return "aspect-[4/3]"
      default:
        return "aspect-video"
    }
  }

  const getSceneBlockDimensions = () => {
    const fixedWidth = 300
    switch (currentProject?.aspect_ratio) {
      case "16:9":
        return { width: fixedWidth, height: Math.round((9 / 16) * fixedWidth) }
      case "9:16":
        return { width: fixedWidth, height: Math.round((16 / 9) * fixedWidth) }
      case "4:3":
        return { width: fixedWidth, height: Math.round((3 / 4) * fixedWidth) }
      default:
        return { width: fixedWidth, height: Math.round((9 / 16) * fixedWidth) }
    }
  }

  if (projectLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!currentProject) {
    return (
      <div className="container mx-auto px-4 h-full">
        <div className="flex h-full flex-col items-center justify-center text-center">
          <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No Project Selected</h3>
          <p className="text-muted-foreground">Please select a film project from the sidebar to manage scenes</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex-shrink-0 container mx-auto px-4 pt-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Scene Timeline</h1>
            <p className="text-muted-foreground">
              {scenes.length} of 100 scenes • Total duration: {formatDuration(getTotalDuration())} • Format:{" "}
              {currentProject.aspect_ratio || "16:9"}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <ToggleGroup
              type="single"
              value={viewMode}
              onValueChange={(value) => value && setViewMode(value as "vertical" | "horizontal")}
            >
              <ToggleGroupItem value="horizontal" aria-label="Timeline view">
                Timeline
              </ToggleGroupItem>
              <ToggleGroupItem value="vertical" aria-label="Vertical view">
                Vertical
              </ToggleGroupItem>
            </ToggleGroup>
            <Button onClick={openCreateScene} disabled={scenes.length >= 100}>
              <Plus className="w-4 h-4 mr-2" />
              Add Scene
            </Button>
          </div>
        </div>
      </div>

      {/* Timeline Content - Scrollable */}
      <div className="flex-1 flex flex-col overflow-hidden pt-6">
        {scenes.length > 0 ? (
          viewMode === "vertical" ? (
            <div className="container mx-auto px-4 pb-8 overflow-y-auto">
              <div className="space-y-4">
                {scenes.map((scene, index) => (
                  <Card key={scene.id} className="relative">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className="font-mono">
                            {scene.scene_number.toString().padStart(2, "0")}
                          </Badge>
                          <div>
                            <CardTitle className="text-lg">{scene.title}</CardTitle>
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{scene.description}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEditScene(scene)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => deleteScene(scene)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {scene.concept_image_url ? (
                        <div className={`${getAspectRatioClass()} bg-muted rounded-lg overflow-hidden`}>
                          <img
                            src={scene.concept_image_url || "/placeholder.svg"}
                            alt={`Concept for ${scene.title}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className={`${getAspectRatioClass()} bg-muted rounded-lg flex items-center justify-center`}
                        >
                          <div className="text-center">
                            <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                            <p className="text-sm text-muted-foreground">No concept image generated</p>
                          </div>
                        </div>
                      )}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          {scene.location || "No location"}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Sun className="w-4 h-4" />
                          {scene.time_of_day || "No time set"}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          {scene.duration_estimate > 0 ? formatDuration(scene.duration_estimate) : "No duration"}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Users className="w-4 h-4" />
                          {scene.characters?.length || 0} character{scene.characters?.length !== 1 ? "s" : ""}
                        </div>
                      </div>
                      {scene.characters && scene.characters.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-2">Characters:</p>
                          <div className="flex flex-wrap gap-2">
                            {scene.characters.map((character) => (
                              <Badge key={character.id} variant="secondary" className="flex items-center gap-2">
                                <Avatar className="w-4 h-4">
                                  <AvatarImage src={character.reference_image_url || "/placeholder.svg"} />
                                  <AvatarFallback className="text-xs">{character.name[0]}</AvatarFallback>
                                </Avatar>
                                {character.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {index < scenes.length - 1 && <div className="absolute left-8 -bottom-4 w-0.5 h-8 bg-border" />}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <div className="relative w-full bg-muted/40 py-4">
              <div className="overflow-x-auto px-4 pb-4 horizontal-timeline-scroll">
                <div className="flex items-center gap-4" style={{ minWidth: "max-content" }}>
                  {scenes.map((scene) => {
                    const dimensions = getSceneBlockDimensions()
                    return (
                      <div
                        key={scene.id}
                        className="relative rounded-md cursor-pointer overflow-hidden shadow-lg hover:shadow-xl transition-shadow flex-shrink-0"
                        style={{
                          width: `${dimensions.width}px`,
                          minWidth: `${dimensions.width}px`,
                          maxWidth: `${dimensions.width}px`,
                          height: `${dimensions.height}px`,
                        }}
                        onClick={() => openEditScene(scene)}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10 z-10" />
                        {scene.concept_image_url ? (
                          <img
                            src={scene.concept_image_url || "/placeholder.svg"}
                            alt={scene.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-secondary flex items-center justify-center">
                            <ImageIcon className="w-8 h-8 text-muted-foreground" />
                          </div>
                        )}
                        <div className="absolute inset-0 z-20 p-3 flex flex-col justify-between text-white">
                          <div>
                            <Badge
                              variant="secondary"
                              className="text-xs font-mono bg-black/60 text-white border-none mb-2"
                            >
                              {scene.scene_number.toString().padStart(2, "0")}
                            </Badge>
                            <h3 className="font-bold text-base line-clamp-2 drop-shadow-md">{scene.title}</h3>
                            {scene.location && <p className="text-xs text-white/80 drop-shadow-sm">{scene.location}</p>}
                          </div>
                          <div className="flex items-center justify-between text-xs font-mono text-white/90 drop-shadow-sm">
                            <span>{formatTimecode(scene.start_time)}</span>
                            <span>{formatDuration(scene.duration_estimate)}</span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="absolute left-6 top-6 text-sm font-medium text-muted-foreground bg-background/80 px-2 py-1 rounded-md z-30">
                Video Track
              </div>
            </div>
          )
        ) : (
          <div className="container mx-auto px-4 h-full">
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No scenes yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first scene to start building your film concept
                </p>
                <Button onClick={openCreateScene}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Scene
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <SceneLightbox
        scene={selectedScene}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        onSave={fetchScenes}
      />
    </div>
  )
}
