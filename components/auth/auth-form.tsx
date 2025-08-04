"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Film, AlertCircle } from "lucide-react"
import { supabase } from "@/lib/auth"
import { useToast } from "@/hooks/use-toast"

export function AuthForm() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    console.log("Attempting authentication:", { email, isSignUp })

    try {
      if (isSignUp) {
        console.log("Signing up new user...")
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        })

        console.log("Sign up response:", { data, error })

        if (error) throw error

        if (data.user && !data.session) {
          toast({
            title: "Check your email",
            description: "We sent you a confirmation link to complete your registration",
          })
        } else {
          toast({
            title: "Account created",
            description: "Welcome! Your account has been created successfully.",
          })
        }
      } else {
        console.log("Signing in existing user...")
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        console.log("Sign in response:", { data, error })

        if (error) throw error

        console.log("Sign in successful, user:", data.user?.email)

        toast({
          title: "Welcome back!",
          description: "You have been signed in successfully.",
        })
      }
    } catch (error: any) {
      console.error("Auth error details:", error)
      const errorMessage = error.message || "Authentication failed"
      setError(errorMessage)
      toast({
        title: "Authentication Error",
        description: errorMessage,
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
          <div className="flex items-center justify-center gap-2 mb-4">
            <Film className="w-8 h-8" />
            <span className="text-2xl font-bold">FilmConcept Studio</span>
          </div>
          <CardTitle>{isSignUp ? "Create Account" : "Sign In"}</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                placeholder="Enter your email"
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                placeholder="Enter your password"
                minLength={6}
              />
              {isSignUp && (
                <p className="text-xs text-muted-foreground mt-1">Password must be at least 6 characters long</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Button
              variant="link"
              onClick={() => {
                setIsSignUp(!isSignUp)
                setError(null)
              }}
              className="text-sm"
              disabled={loading}
            >
              {isSignUp ? "Already have an account? Sign in" : "Need an account? Sign up"}
            </Button>
          </div>

          <div className="mt-4 text-center">
            <Button variant="outline" size="sm" onClick={() => (window.location.href = "/debug")} className="text-xs">
              Having trouble? View Debug Info
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
