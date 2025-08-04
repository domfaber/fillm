"use client"

import { Button } from "@/components/ui/button"
import { LogOut, Clapperboard, Users, Settings } from "lucide-react"
import { useAuth } from "@/components/auth/auth-provider"
import { useProject } from "@/components/project-provider"
import { CreditsDisplay } from "@/components/billing/credits-display"
import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

export function Navigation() {
  const { signOut, user } = useAuth()
  const { currentProject } = useProject()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const pathname = usePathname()

  if (!user) {
    return null
  }

  const handleSignOut = async () => {
    if (isSigningOut) return

    setIsSigningOut(true)
    try {
      await signOut()
    } catch (error) {
      console.error("Error during sign out:", error)
    } finally {
      setIsSigningOut(false)
    }
  }

  const isActive = (path: string) => pathname === path

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            {currentProject && (
              <div>
                <h1 className="text-lg font-semibold">{currentProject.name}</h1>
                {currentProject.description && (
                  <p className="text-sm text-muted-foreground">{currentProject.description}</p>
                )}
              </div>
            )}

            {/* Navigation Menu */}
            {currentProject && (
              <div className="flex items-center gap-1 ml-8">
                <Button
                  variant={isActive("/") ? "default" : "ghost"}
                  size="sm"
                  className="flex items-center gap-2"
                  asChild
                >
                  <Link href="/">
                    <Clapperboard className="w-4 h-4" />
                    Scenes
                  </Link>
                </Button>

                <Button
                  variant={isActive("/characters") ? "default" : "ghost"}
                  size="sm"
                  className="flex items-center gap-2"
                  asChild
                >
                  <Link href="/characters">
                    <Users className="w-4 h-4" />
                    Characters
                  </Link>
                </Button>

                <Button
                  variant={isActive("/settings") ? "default" : "ghost"}
                  size="sm"
                  className="flex items-center gap-2"
                  asChild
                >
                  <Link href="/settings">
                    <Settings className="w-4 h-4" />
                    Project Settings
                  </Link>
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <CreditsDisplay />

            <Button variant="ghost" size="sm" onClick={handleSignOut} disabled={isSigningOut}>
              <LogOut className="w-4 h-4" />
              {isSigningOut && <span className="ml-2">Signing out...</span>}
            </Button>
          </div>
        </div>
      </div>
    </nav>
  )
}
