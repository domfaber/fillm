"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Users } from "lucide-react"
import { createTeam } from "@/lib/auth"
import { useAuth } from "./auth-provider"
import { useToast } from "@/hooks/use-toast"

export function TeamSetup() {
  const [teamName, setTeamName] = useState("")
  const [loading, setLoading] = useState(false)
  const { user, refreshTeams } = useAuth()
  const { toast } = useToast()

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setLoading(true)
    try {
      const slug = generateSlug(teamName)
      await createTeam(teamName, slug, user.id)
      await refreshTeams()
      toast({
        title: "Success",
        description: "Team created successfully",
      })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <CardTitle>Create Your Team</CardTitle>
          <p className="text-sm text-muted-foreground">Set up your film production team to get started</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="teamName">Team Name</Label>
              <Input
                id="teamName"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g., Sunset Studios, Creative Films"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading || !teamName.trim()}>
              {loading ? "Creating..." : "Create Team"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
