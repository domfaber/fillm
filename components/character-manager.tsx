"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Plus, Edit, Trash2, User, Sparkles } from "lucide-react"
import { supabase, type Character, type FilmProject } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import { generateCharacterPrompt } from "@/lib/mention-parser"
import { useAuth } from "@/components/auth/auth-provider"
import { useProject } from "@/components/project-provider"
import { deductCredits } from "@/lib/auth"

interface CharacterManagerProps {
  onCharacterSelect?: (character: Character) => void
  selectedCharacters?: Character[]
}

export function CharacterManager({ onCharacterSelect, selectedCharacters = [] }: CharacterManagerProps) {
  const [characters, setCharacters] = useState<Character[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null)
  const [formData, setFormData] = useState({ name: "", description: "" })
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const { toast } = useToast()
  const { currentTeam, user } = useAuth()
  const { currentProject, loading: projectLoading } = useProject()

  useEffect(() => {
    if (currentProject && !projectLoading) {
      console.log("Fetching characters for project:", currentProject.name)
      fetchCharacters()
    }
  }, [currentProject, projectLoading])

  const fetchCharacters = async () => {
    if (!currentProject) return

    console.log("Fetching characters for project ID:", currentProject.id)

    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .eq("project_id", currentProject.id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching characters:", error)
      toast({
        title: "Error",
        description: "Failed to fetch characters",
        variant: "destructive",
      })
    } else {
      console.log("Fetched characters:", data?.length || 0)
      setCharacters(data || [])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim() || !formData.description.trim()) {
      toast({
        title: "Error",
        description: "Name and description are required",
        variant: "destructive",
      })
      return
    }

    if (!currentProject || !currentTeam || !user) {
      toast({
        title: "Error",
        description: "No project selected",
        variant: "destructive",
      })
      return
    }

    try {
      if (editingCharacter) {
        const { error } = await supabase
          .from("characters")
          .update({
            name: formData.name,
            description: formData.description,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingCharacter.id)
          .eq("project_id", currentProject.id)

        if (error) throw error
        toast({ title: "Success", description: "Character updated successfully" })
      } else {
        const { error } = await supabase.from("characters").insert({
          name: formData.name,
          description: formData.description,
          team_id: currentTeam.id,
          project_id: currentProject.id,
        })

        if (error) throw error
        toast({ title: "Success", description: "Character created successfully" })
      }

      setFormData({ name: "", description: "" })
      setEditingCharacter(null)
      setIsDialogOpen(false)
      fetchCharacters()
    } catch (error: any) {
      console.error("Error saving character:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save character",
        variant: "destructive",
      })
    }
  }

  const generateReferenceImage = async (character: Character) => {
    if (!currentTeam || !user) {
      toast({
        title: "Error",
        description: "Authentication required",
        variant: "destructive",
      })
      return
    }

    // Check and deduct credits
    const creditsDeducted = await deductCredits(currentTeam.id, user.id, "character_image", character.id)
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
      const prompt = generateCharacterPrompt(character, currentProject as FilmProject)

      console.log("Generating character reference with prompt:", prompt)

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

      console.log("Received character image URL:", imageUrl)

      const { error } = await supabase
        .from("characters")
        .update({ reference_image_url: imageUrl })
        .eq("id", character.id)
        .eq("project_id", currentProject!.id)

      if (error) throw error

      toast({ title: "Success", description: "Reference image generated successfully" })
      fetchCharacters()
    } catch (error: any) {
      console.error("Error generating reference image:", error)
      toast({
        title: "Error",
        description: `Failed to generate reference image: ${error.message}`,
        variant: "destructive",
      })
    } finally {
      setIsGeneratingImage(false)
    }
  }

  const deleteCharacter = async (id: string) => {
    if (!currentProject) return

    try {
      const { error } = await supabase.from("characters").delete().eq("id", id).eq("project_id", currentProject.id)

      if (error) throw error
      toast({ title: "Success", description: "Character deleted successfully" })
      fetchCharacters()
    } catch (error: any) {
      console.error("Error deleting character:", error)
      toast({
        title: "Error",
        description: "Failed to delete character",
        variant: "destructive",
      })
    }
  }

  const openEditDialog = (character: Character) => {
    setEditingCharacter(character)
    setFormData({ name: character.name, description: character.description })
    setIsDialogOpen(true)
  }

  const openCreateDialog = () => {
    setEditingCharacter(null)
    setFormData({ name: "", description: "" })
    setIsDialogOpen(true)
  }

  if (projectLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading project...</p>
        </div>
      </div>
    )
  }

  if (!currentProject) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <User className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No Project Selected</h3>
          <p className="text-muted-foreground">Please select a film project from the sidebar to manage characters</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Character Library</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="w-4 h-4 mr-2" />
              Add Character
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingCharacter ? "Edit Character" : "Create New Character"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                placeholder="Character name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <Textarea
                placeholder="Character description (appearance, personality, role, etc.)"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                required
              />
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {editingCharacter ? "Update" : "Create"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {characters.map((character) => (
          <Card key={character.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={character.reference_image_url || "/placeholder.svg"} />
                  <AvatarFallback>
                    <User className="w-6 h-6" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <CardTitle className="text-lg">{character.name}</CardTitle>
                  {selectedCharacters.some((c) => c.id === character.id) && (
                    <Badge variant="secondary" className="mt-1">
                      Selected
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground line-clamp-3">{character.description}</p>
              <div className="flex gap-2">
                {onCharacterSelect && (
                  <Button size="sm" variant="outline" onClick={() => onCharacterSelect(character)} className="flex-1">
                    Select
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => generateReferenceImage(character)}
                  disabled={isGeneratingImage}
                >
                  <Sparkles className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => openEditDialog(character)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => deleteCharacter(character.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {characters.length === 0 && (
        <div className="text-center py-12">
          <User className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No characters yet</h3>
          <p className="text-muted-foreground mb-4">Create your first character to get started with scene planning</p>
          <Button onClick={openCreateDialog}>
            <Plus className="w-4 h-4 mr-2" />
            Add Character
          </Button>
        </div>
      )}
    </div>
  )
}
