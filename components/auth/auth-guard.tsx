"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle, RefreshCw } from "lucide-react"

import { useAuth } from "./auth-provider"
import { AuthForm } from "./auth-form"
import { TeamSetup } from "./team-setup"

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, teams, currentTeam, loading, error, retryAuth } = useAuth()
  const [showRetry, setShowRetry] = useState(false)

  // Show retry option after 10 seconds of loading
  useEffect(() => {
    if (loading) {
      const timeout = setTimeout(() => {
        setShowRetry(true)
      }, 10000)

      return () => clearTimeout(timeout)
    } else {
      setShowRetry(false)
    }
  }, [loading])

  console.log("AuthGuard state:", {
    user: user?.email,
    teams: teams.length,
    currentTeam: currentTeam?.name,
    loading,
    error,
  })

  // Show error state with retry option
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-destructive mb-4" />
            <CardTitle>Authentication Error</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">{error}</p>
            <div className="space-y-2">
              <Button onClick={retryAuth} className="w-full">
                <RefreshCw className="w-4 h-4 mr-2" />
                Retry Authentication
              </Button>
              <Button variant="outline" onClick={() => (window.location.href = "/debug")} className="w-full">
                View Debug Info
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Show loading state with retry option
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground mb-2">Checking authentication...</p>
            <p className="text-xs text-muted-foreground">This may take a moment</p>

            {showRetry && (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-muted-foreground">Taking longer than expected?</p>
                <Button size="sm" variant="outline" onClick={retryAuth}>
                  <RefreshCw className="w-3 h-3 mr-2" />
                  Retry
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // If no user, show auth form
  if (!user) {
    console.log("No user, showing auth form")
    return <AuthForm />
  }

  // If user but no teams, show team setup
  if (teams.length === 0) {
    console.log("User but no teams, showing team setup")
    return <TeamSetup />
  }

  // If teams exist but no current team selected, show team selection
  if (!currentTeam) {
    console.log("Teams exist but no current team selected")
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Select Team</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">Please select a team to continue</p>
            <p className="text-xs text-muted-foreground">Available teams: {teams.length}</p>
            <Button onClick={retryAuth} className="mt-4">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // User is authenticated and has a team selected
  console.log("User authenticated with team, showing app")
  return <>{children}</>
}
