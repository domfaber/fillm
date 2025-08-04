"use client"

import type React from "react"

import { createContext, useContext, useState, useEffect } from "react"
import { supabase, type FilmProject } from "@/lib/supabase"
import { useAuth } from "@/components/auth/auth-provider"

interface ProjectContextType {
  currentProject: FilmProject | null
  setCurrentProject: (project: FilmProject | null) => void
  projects: FilmProject[]
  refreshProjects: () => Promise<void>
  loading: boolean
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined)

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [currentProject, setCurrentProject] = useState<FilmProject | null>(null)
  const [projects, setProjects] = useState<FilmProject[]>([])
  const [loading, setLoading] = useState(true)
  const { currentTeam } = useAuth()

  // Persist project selection in localStorage
  const setCurrentProjectWithPersistence = (project: FilmProject | null) => {
    setCurrentProject(project)
    if (project) {
      localStorage.setItem(`currentProject_${currentTeam?.id}`, project.id)
    } else {
      localStorage.removeItem(`currentProject_${currentTeam?.id}`)
    }
  }

  useEffect(() => {
    if (currentTeam) {
      refreshProjects()
    } else {
      setProjects([])
      setCurrentProject(null)
      setLoading(false)
    }
  }, [currentTeam])

  const refreshProjects = async () => {
    if (!currentTeam) return

    setLoading(true)
    try {
      const { data, error } = await supabase
        .from("film_projects")
        .select("*")
        .eq("team_id", currentTeam.id)
        .order("created_at", { ascending: false })

      if (error) {
        if (error.code === "42P01" || error.message?.includes("film_projects")) {
          console.warn("film_projects table missing. Run migration scripts `017-020` and reload.")
          setProjects([])
          setCurrentProject(null)
          setLoading(false)
          return
        }
        throw error
      }

      setProjects(data ?? [])

      // Restore previously selected project or select first one
      const savedProjectId = localStorage.getItem(`currentProject_${currentTeam.id}`)
      let projectToSelect: FilmProject | null = null

      if (savedProjectId && data) {
        projectToSelect = data.find((p) => p.id === savedProjectId) || null
      }

      if (!projectToSelect && data && data.length > 0) {
        projectToSelect = data[0]
      }

      if (projectToSelect) {
        setCurrentProject(projectToSelect)
        localStorage.setItem(`currentProject_${currentTeam.id}`, projectToSelect.id)
      } else {
        setCurrentProject(null)
        localStorage.removeItem(`currentProject_${currentTeam.id}`)
      }
    } catch (err: any) {
      console.error("Error fetching projects:", err)
      setProjects([])
      setCurrentProject(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <ProjectContext.Provider
      value={{
        currentProject,
        setCurrentProject: setCurrentProjectWithPersistence,
        projects,
        refreshProjects,
        loading,
      }}
    >
      {children}
    </ProjectContext.Provider>
  )
}

export function useProject() {
  const context = useContext(ProjectContext)
  if (context === undefined) {
    throw new Error("useProject must be used within a ProjectProvider")
  }
  return context
}
