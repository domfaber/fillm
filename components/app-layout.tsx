"use client"

import type React from "react"

import { ProjectSidebar } from "@/components/project-sidebar"
import { Navigation } from "@/components/navigation"
import { useProject } from "@/components/project-provider"

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { currentProject, setCurrentProject } = useProject()

  return (
    <div className="flex h-screen">
      <ProjectSidebar currentProject={currentProject} onProjectChange={setCurrentProject} />
      <div className="flex-1 flex flex-col min-w-0">
        <Navigation />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
