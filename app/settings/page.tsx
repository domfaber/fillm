import { ProjectSettingsComponent } from "@/components/project-settings"

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <ProjectSettingsComponent />
      </div>
    </div>
  )
}
