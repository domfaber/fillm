"use client"

import type React from "react"

import { createContext, useContext, useEffect, useState } from "react"
import type { User } from "@supabase/supabase-js"
import { supabase, type Team, getUserTeams } from "@/lib/auth"

interface AuthContextType {
  user: User | null
  teams: Team[]
  currentTeam: Team | null
  setCurrentTeam: (team: Team) => void
  loading: boolean
  error: string | null
  signOut: () => Promise<void>
  refreshTeams: () => Promise<void>
  retryAuth: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [teams, setTeams] = useState<Team[]>([])
  const [currentTeam, setCurrentTeam] = useState<Team | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  let mounted = true

  const clearAuthState = () => {
    setUser(null)
    setTeams([])
    setCurrentTeam(null)
    setError(null)
  }

  const initializeAuth = async (isRetry = false) => {
    try {
      if (!isRetry) {
        console.log("=== AUTH INITIALIZATION START ===")
        setLoading(true)
        setError(null)
      }

      // Check environment variables
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        throw new Error("Missing Supabase environment variables")
      }

      console.log("Environment check passed")

      // Test database connection first
      try {
        const { error: dbError } = await supabase.from("teams").select("count").limit(1)
        if (dbError && dbError.code !== "42P01") {
          // 42P01 is "table doesn't exist" which is expected if migrations haven't run
          throw new Error(`Database connection failed: ${dbError.message}`)
        }
        console.log("Database connection test passed")
      } catch (dbError: any) {
        console.warn("Database test failed:", dbError.message)
        // Continue anyway - might be a table issue, not connection
      }

      // Get current session with proper timeout
      const sessionPromise = supabase.auth.getSession()
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Session timeout after 10 seconds")), 10000),
      )

      let sessionResult
      try {
        sessionResult = (await Promise.race([sessionPromise, timeoutPromise])) as any
      } catch (timeoutError) {
        console.error("Session timeout, retrying...")
        if (retryCount < 2) {
          setRetryCount((prev) => prev + 1)
          setTimeout(() => initializeAuth(true), 2000)
          return
        }
        throw new Error("Authentication service unavailable")
      }

      const {
        data: { session },
        error: sessionError,
      } = sessionResult

      if (sessionError) {
        console.error("Session error:", sessionError)
        throw new Error(`Authentication error: ${sessionError.message}`)
      }

      console.log("Session check result:", session?.user?.email || "No session")

      if (mounted) {
        setUser(session?.user ?? null)
      }

      if (session?.user && mounted) {
        console.log("Loading teams for user:", session.user.email)
        try {
          await loadUserTeams(session.user.id)
        } catch (teamError: any) {
          console.error("Error loading teams:", teamError)
          // Don't fail auth completely if teams fail to load
          if (mounted) {
            setTeams([])
            setCurrentTeam(null)
            setError(`Teams loading failed: ${teamError.message}`)
            setLoading(false)
          }
          return
        }
      } else if (mounted) {
        console.log("No user session found")
        clearAuthState()
        setLoading(false)
      }

      // Reset retry count on success
      setRetryCount(0)
      console.log("=== AUTH INITIALIZATION SUCCESS ===")
    } catch (error: any) {
      console.error("Auth initialization error:", error)
      if (mounted) {
        clearAuthState()
        setError(error.message || "Authentication failed")
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    initializeAuth()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return

      console.log("Auth state change:", event, session?.user?.email || "No user")

      try {
        if (event === "SIGNED_OUT" || !session?.user) {
          clearAuthState()
          setLoading(false)
        } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          setUser(session.user)
          setError(null)
          await loadUserTeams(session.user.id)
        }
      } catch (error: any) {
        console.error("Auth state change error:", error)
        setError(error.message)
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const loadUserTeams = async (userId: string) => {
    try {
      console.log("Loading teams for user:", userId)

      const userTeams = await getUserTeams(userId)

      if (mounted) {
        setTeams(userTeams)

        // Set current team
        if (userTeams.length > 0) {
          // Try to restore previously selected team
          const savedTeamId = localStorage.getItem(`currentTeam_${userId}`)
          const savedTeam = savedTeamId ? userTeams.find((t) => t.id === savedTeamId) : null
          setCurrentTeam(savedTeam || userTeams[0])
        } else {
          setCurrentTeam(null)
        }

        setLoading(false)
        setError(null)
      }
    } catch (error: any) {
      console.error("Error loading teams:", error)
      throw error
    }
  }

  const signOut = async () => {
    try {
      setLoading(true)
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      clearAuthState()
      localStorage.clear() // Clear all stored data
    } catch (error: any) {
      console.error("Sign out error:", error)
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const refreshTeams = async () => {
    if (user) {
      await loadUserTeams(user.id)
    }
  }

  const retryAuth = async () => {
    setRetryCount(0)
    await initializeAuth()
  }

  const setCurrentTeamWithPersistence = (team: Team) => {
    setCurrentTeam(team)
    if (user) {
      localStorage.setItem(`currentTeam_${user.id}`, team.id)
    }
  }

  const value = {
    user,
    teams,
    currentTeam,
    setCurrentTeam: setCurrentTeamWithPersistence,
    loading,
    error,
    signOut,
    refreshTeams,
    retryAuth,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
