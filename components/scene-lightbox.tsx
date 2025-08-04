"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Sparkles, Clock, MapPin, Sun, Users, X } from "lucide-react"
import { parseMentions, generateEnhancedPrompt } from "@/lib/mention-parser"
import { supabase, type Scene, type Character, type FilmProject } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import { MentionTextarea } from "./mention-textarea"
import { useAuth } from "@/components/auth/auth-provider"
import { useProject } from "@/components/project-provider"
import { deductCredits } from "@/lib/auth"

interface SceneLightboxProps {
  scene: Scene | null
  isOpen: boolean
  onClose: () => void
  onSave: () => void
}

export function SceneLightbox({ scene, isOpen, onClose, onSave }: SceneLightboxProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    location: "",
    time_of_day: "",
    duration_estimate: 0,
  })
  const [characters, setCharacters] = useState<Character[]>([])
  const [selectedCharacters, setSelectedCharacters] = useState<Character[]>([])
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const { toast } = useToast()
  const { currentTeam, user } = useAuth()
  const { currentProject } = useProject()

  useEffect(() => {
    if (scene) {
      setFormData({
        title: scene.title,
        description: scene.description,
        location: scene.location || "",
        time_of_day: scene.time_of_day || "",
        duration_estimate: scene.duration_estimate,
      })
      setSelectedCharacters(scene.characters || [])
    } else {
      setFormData({
        title: "",
        description: "",
        location: "",
        time_of_day: "",
        duration_estimate: 0,
      })
      setSelectedCharacters([])
    }
  }, [scene])

  useEffect(() => {
    if (isOpen && currentProject) {
      fetchCharacters()
    }
  }, [isOpen, currentProject])

  const fetchCharacters = async () => {
    if (!currentProject) return

    console.log("Fetching characters for project:", currentProject.id)

    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .eq("project_id", currentProject.id)
      .order("name")

    if (!error) {
      console.log("Fetched characters:", data?.length || 0)
      setCharacters(data || [])
    } else {
      console.error("Error fetching characters:", error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title.trim() || !formData.description.trim()) {
      toast({
        title: "Error",
        description: "Title and description are required",
        variant: "destructive",
      })
      return
    }

    if (!currentProject || !currentTeam) {
      toast({
        title: "Error",
        description: "No project selected",
        variant: "destructive",
      })
      return
    }

    try {
      if (scene) {
        console.log("Updating existing scene:", scene.id)
        // Update existing scene
        const { error: sceneError } = await supabase
          .from("scenes")
          .update({
            title: formData.title,
            description: formData.description,
            location: formData.location,
            time_of_day: formData.time_of_day,
            duration_estimate: formData.duration_estimate,
            updated_at: new Date().toISOString(),
          })
          .eq("id", scene.id)
          .eq("project_id", currentProject.id)

        if (sceneError) throw sceneError

        // Update scene characters
        await supabase.from("scene_characters").delete().eq("scene_id", scene.id)

        if (selectedCharacters.length > 0) {
          const sceneCharacters = selectedCharacters.map((char) => ({
            scene_id: scene.id,
            character_id: char.id,
          }))

          const { error: charactersError } = await supabase.from("scene_characters").insert(sceneCharacters)

          if (charactersError) throw charactersError
        }

        toast({ title: "Success", description: "Scene updated successfully" })
      } else {
        console.log("Creating new scene for project:", currentProject.id)

        // Create new scene - find next available scene number
        const { data: existingScenes } = await supabase
          .from("scenes")
          .select("scene_number")
          .eq("project_id", currentProject.id)
          .order("scene_number")

        let nextSceneNumber = 1
        const usedNumbers = existingScenes?.map((s) => s.scene_number) || []

        for (let i = 1; i <= 100; i++) {
          if (!usedNumbers.includes(i)) {
            nextSceneNumber = i
            break
          }
        }

        console.log("Next scene number:", nextSceneNumber)

        // Try inserting; if a race-condition hits the UNIQUE constraint, retry
        let newScene
        for (let attempt = 0; attempt < 3; attempt++) {
          const { data, error } = await supabase
            .from("scenes")
            .insert({
              team_id: currentTeam.id,
              project_id: currentProject.id,
              scene_number: nextSceneNumber,
              title: formData.title,
              description: formData.description,
              location: formData.location,
              time_of_day: formData.time_of_day,
              duration_estimate: formData.duration_estimate,
            })
            .select()
            .single()

          if (!error) {
            newScene = data
            console.log("Created new scene:", newScene.id)
            break // success
          }

          console.error("Error creating scene (attempt", attempt + 1, "):", error)

          // if duplicate key, recompute the next free number and retry
          if (error.code === "23505" || error.message?.includes("scene_number")) {
            const { data: usedAgain } = await supabase
              .from("scenes")
              .select("scene_number")
              .eq("project_id", currentProject.id)

            const usedNums = (usedAgain ?? []).map((s) => s.scene_number)
            nextSceneNumber = [...Array(100).keys()].map((n) => n + 1).find((n) => !usedNums.includes(n))!
            console.log("Retrying with scene number:", nextSceneNumber)
            continue // retry
          }

          // any other error – rethrow
          throw error
        }

        if (!newScene) throw new Error("Unable to create scene after 3 attempts")

        // Add scene characters
        if (selectedCharacters.length > 0) {
          const sceneCharacters = selectedCharacters.map((char) => ({
            scene_id: newScene.id,
            character_id: char.id,
          }))

          const { error: charactersError } = await supabase.from("scene_characters").insert(sceneCharacters)

          if (charactersError) {
            console.error("Error adding scene characters:", charactersError)
            throw charactersError
          }
        }

        // Auto-generate concept image for new scene
        if (currentTeam && user) {
          console.log("Auto-generating concept image for new scene...")

          // Check and deduct credits
          const creditsDeducted = await deductCredits(currentTeam.id, user.id, "scene_image", newScene.id)
          if (creditsDeducted) {
            try {
              // Parse mentioned characters from description
              const mentionedCharacters = parseMentions(formData.description, characters)

              // Generate enhanced prompt with character details and film settings
              const prompt = generateEnhancedPrompt(
                formData.title,
                formData.description,
                formData.location,
                formData.time_of_day,
                selectedCharacters,
                mentionedCharacters,
                currentProject as FilmProject,
              )

              console.log("Auto-generating concept image with prompt:", prompt)

              const response = await fetch("/api/generate-image", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt }),
              })

              if (response.ok) {
                const { imageUrl } = await response.json()

                if (imageUrl) {
                  await supabase
                    .from("scenes")
                    .update({ concept_image_url: imageUrl })
                    .eq("id", newScene.id)
                    .eq("project_id", currentProject.id)

                  console.log("Auto-generated concept image successfully")
                }
              } else {
                console.warn("Failed to auto-generate concept image, but scene was created")
              }
            } catch (imageError) {
              console.warn("Error auto-generating concept image:", imageError)
              // Don't fail scene creation if image generation fails
            }
          } else {
            console.log("Insufficient credits for auto-generating concept image")
          }
        }

        toast({ title: "Success", description: "Scene created successfully" })
      }

      onSave()
      onClose()
    } catch (error: any) {
      console.error("Error saving scene:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save scene",
        variant: "destructive",
      })
    }
  }

  const generateConceptImage = async () => {
    if (!scene || !currentProject || !currentTeam || !user) {
      toast({
        title: "Error",
        description: "Authentication required",
        variant: "destructive",
      })
      return
    }

    // Check and deduct credits
    const creditsDeducted = await deductCredits(currentTeam.id, user.id, "scene_image", scene.id)
    if (!creditsDeducted) {
      toast({
        title: "Insufficient Credits",
        description: "You need at least 1 credit to generate an image",
        variant: "destructive",
      })
      return
    }

    setIsGeneratingImage(true)
    try {
      // Parse mentioned characters from description
      const mentionedCharacters = parseMentions(formData.description, characters)

      // Generate enhanced prompt with character details and film settings
      const prompt = generateEnhancedPrompt(
        formData.title,
        formData.description,
        formData.location,
        formData.time_of_day,
        selectedCharacters,
        mentionedCharacters,
        currentProject as FilmProject,
      )

      console.log("Generating concept image with enhanced prompt:", prompt)

      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || errorData.error || "Failed to generate image")
      }

      const { imageUrl } = await response.json()

      if (!imageUrl) {
        throw new Error("No image URL received from API")
      }

      console.log("Received image URL:", imageUrl)

      const { error } = await supabase
        .from("scenes")
        .update({ concept_image_url: imageUrl })
        .eq("id", scene.id)
        .eq("project_id", currentProject.id)

      if (error) throw error

      toast({ title: "Success", description: "Concept image generated successfully" })
      onSave()
    } catch (error: any) {
      console.error("Error generating concept image:", error)
      toast({
        title: "Error",
        description: `Failed to generate concept image: ${error.message}`,
        variant: "destructive",
      })
    } finally {
      setIsGeneratingImage(false)
    }
  }

  const addCharacter = (character: Character) => {
    if (!selectedCharacters.find((c) => c.id === character.id)) {
      setSelectedCharacters([...selectedCharacters, character])
    }
  }

  const removeCharacter = (characterId: string) => {
    setSelectedCharacters(selectedCharacters.filter((c) => c.id !== characterId))
  }

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
  }

  if (!currentProject) {
    return null
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{scene ? `Edit Scene ${scene.scene_number}` : "Create New Scene"}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Form */}
          <div className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Scene Title</Label>
                <Input
                  id="title"
                  placeholder="Enter scene title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="text-foreground bg-background"
                />
              </div>

              <div>
                <Label htmlFor="description">Scene Description</Label>
                <MentionTextarea
                  value={formData.description}
                  onChange={(value) => setFormData({ ...formData, description: value })}
                  placeholder="Describe what happens in this scene... Use @CharacterName to reference characters"
                  characters={characters}
                  rows={4}
                  className="text-foreground bg-background"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Tip: Type @ to mention characters and include their details in image generation
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Kitchen, Park, Office"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="text-foreground bg-background"
                  />
                </div>

                <div>
                  <Label htmlFor="time_of_day">Time of Day</Label>
                  <Select
                    value={formData.time_of_day}
                    onValueChange={(value) => setFormData({ ...formData, time_of_day: value })}
                  >
                    <SelectTrigger className="text-foreground bg-background">
                      <SelectValue placeholder="Select time" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dawn">Dawn</SelectItem>
                      <SelectItem value="morning">Morning</SelectItem>
                      <SelectItem value="afternoon">Afternoon</SelectItem>
                      <SelectItem value="evening">Evening</SelectItem>
                      <SelectItem value="night">Night</SelectItem>
                      <SelectItem value="midnight">Midnight</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="duration">Duration Estimate (seconds)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="0"
                  value={formData.duration_estimate}
                  onChange={(e) =>
                    setFormData({ ...formData, duration_estimate: Number.parseInt(e.target.value) || 0 })
                  }
                  className="text-foreground bg-background"
                />
                {formData.duration_estimate > 0 && (
                  <p className="text-sm text-muted-foreground mt-1">{formatDuration(formData.duration_estimate)}</p>
                )}
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {scene ? "Update Scene" : "Create Scene"}
                </Button>
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>

          {/* Right Column - Characters and Image */}
          <div className="space-y-4">
            {/* Project Settings Preview */}
            {currentProject && (
              <div className="bg-muted/50 p-3 rounded-lg">
                <h4 className="text-sm font-medium mb-2">Project Style</h4>
                <p className="text-xs text-muted-foreground">
                  {currentProject.aesthetic_instructions}
                  {currentProject.visual_style && ` • ${currentProject.visual_style}`}
                  {currentProject.mood && ` • ${currentProject.mood}`}
                </p>
              </div>
            )}

            {/* Character Selection */}
            <div>
              <Label>Characters in Scene</Label>
              <div className="mt-2 space-y-2">
                {selectedCharacters.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedCharacters.map((character) => (
                      <Badge key={character.id} variant="secondary" className="flex items-center gap-2">
                        <Avatar className="w-4 h-4">
                          <AvatarImage src={character.reference_image_url || "/placeholder.svg"} />
                          <AvatarFallback className="text-xs">{character.name[0]}</AvatarFallback>
                        </Avatar>
                        {character.name}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                          onClick={() => removeCharacter(character.id)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No characters selected</p>
                )}

                <Select
                  onValueChange={(value) => {
                    const character = characters.find((c) => c.id === value)
                    if (character) addCharacter(character)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Add character to scene" />
                  </SelectTrigger>
                  <SelectContent>
                    {characters
                      .filter((c) => !selectedCharacters.find((sc) => sc.id === c.id))
                      .map((character) => (
                        <SelectItem key={character.id} value={character.id}>
                          <div className="flex items-center gap-2">
                            <Avatar className="w-6 h-6">
                              <AvatarImage src={character.reference_image_url || "/placeholder.svg"} />
                              <AvatarFallback className="text-xs">{character.name[0]}</AvatarFallback>
                            </Avatar>
                            {character.name}
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Mentioned Characters */}
            {(() => {
              const mentionedCharacters = parseMentions(formData.description, characters)
              return (
                mentionedCharacters.length > 0 && (
                  <div>
                    <Label>Mentioned in Description</Label>
                    <div className="mt-2">
                      <div className="flex flex-wrap gap-2">
                        {mentionedCharacters.map((character) => (
                          <Badge key={character.id} variant="outline" className="flex items-center gap-2">
                            <Avatar className="w-4 h-4">
                              <AvatarImage src={character.reference_image_url || "/placeholder.svg"} />
                              <AvatarFallback className="text-xs">{character.name[0]}</AvatarFallback>
                            </Avatar>
                            {character.name}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        These characters will be included in image generation with their full descriptions
                      </p>
                    </div>
                  </div>
                )
              )
            })()}

            {/* Concept Image */}
            {scene && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Concept Image</Label>
                  <Button size="sm" variant="outline" onClick={generateConceptImage} disabled={isGeneratingImage}>
                    <Sparkles className="w-4 h-4 mr-2" />
                    {isGeneratingImage ? "Generating..." : "Generate"}
                  </Button>
                </div>

                {scene.concept_image_url ? (
                  <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                    <img
                      src={scene.concept_image_url || "/placeholder.svg"}
                      alt={`Concept for ${scene.title}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <Sparkles className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">Generate a concept image for this scene</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Scene Metadata */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4" />
                {formData.location || "No location"}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Sun className="w-4 h-4" />
                {formData.time_of_day || "No time set"}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                {formData.duration_estimate > 0 ? formatDuration(formData.duration_estimate) : "No duration"}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                {selectedCharacters.length} character{selectedCharacters.length !== 1 ? "s" : ""}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
