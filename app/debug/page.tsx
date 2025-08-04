"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { supabase } from "@/lib/auth"

export default function DebugPage() {
  const [debugInfo, setDebugInfo] = useState<any>({})
  const [loading, setLoading] = useState(false)

  const runDiagnostics = async () => {
    setLoading(true)
    const info: any = {}

    try {
      // Check environment variables
      info.env = {
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "Missing",
        supabaseKeyExists: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      }

      // Check current session
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        info.session = {
          user: sessionData.session?.user?.email || "No user",
          error: sessionError?.message || "No error",
        }
      } catch (err: any) {
        info.session = { error: err.message }
      }

      // Test database connection
      try {
        const { data: dbTest, error: dbError } = await supabase.from("teams").select("count").limit(1)

        info.database = {
          connected: !dbError,
          error: dbError?.message || "Connected successfully",
          tablesExist: !!dbTest,
        }
      } catch (err: any) {
        info.database = { connected: false, error: err.message }
      }

      // Test auth methods
      try {
        const { data: authTest, error: authError } = await supabase.auth.getUser()
        info.auth = {
          working: !authError,
          error: authError?.message || "Auth working",
          user: authTest.user?.email || "No user",
        }
      } catch (err: any) {
        info.auth = { working: false, error: err.message }
      }

      setDebugInfo(info)
    } catch (error: any) {
      setDebugInfo({ error: error.message })
    } finally {
      setLoading(false)
    }
  }

  const testSignIn = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: "test@example.com",
        password: "testpassword123",
      })

      console.log("Test sign in result:", { data, error })
      alert(`Sign in test: ${error ? error.message : "Success"}`)
    } catch (err: any) {
      console.error("Test sign in error:", err)
      alert(`Sign in error: ${err.message}`)
    }
  }

  useEffect(() => {
    runDiagnostics()
  }, [])

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Authentication Debug</h1>
          <p className="text-muted-foreground">Diagnostic information for troubleshooting login issues</p>
        </div>

        <div className="flex gap-4">
          <Button onClick={runDiagnostics} disabled={loading}>
            {loading ? "Running..." : "Run Diagnostics"}
          </Button>
          <Button onClick={testSignIn} variant="outline">
            Test Sign In
          </Button>
        </div>

        {Object.keys(debugInfo).length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Environment */}
            <Card>
              <CardHeader>
                <CardTitle>Environment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span>Supabase URL:</span>
                  <Badge variant={debugInfo.env?.supabaseUrl !== "Missing" ? "default" : "destructive"}>
                    {debugInfo.env?.supabaseUrl !== "Missing" ? "Set" : "Missing"}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Supabase Key:</span>
                  <Badge variant={debugInfo.env?.supabaseKeyExists ? "default" : "destructive"}>
                    {debugInfo.env?.supabaseKeyExists ? "Set" : "Missing"}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Session */}
            <Card>
              <CardHeader>
                <CardTitle>Current Session</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span>User:</span>
                  <span className="text-sm">{debugInfo.session?.user || "None"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <Badge variant={debugInfo.session?.error === "No error" ? "default" : "destructive"}>
                    {debugInfo.session?.error === "No error" ? "OK" : "Error"}
                  </Badge>
                </div>
                {debugInfo.session?.error !== "No error" && (
                  <div className="text-sm text-destructive">{debugInfo.session?.error}</div>
                )}
              </CardContent>
            </Card>

            {/* Database */}
            <Card>
              <CardHeader>
                <CardTitle>Database Connection</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span>Connected:</span>
                  <Badge variant={debugInfo.database?.connected ? "default" : "destructive"}>
                    {debugInfo.database?.connected ? "Yes" : "No"}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Tables:</span>
                  <Badge variant={debugInfo.database?.tablesExist ? "default" : "secondary"}>
                    {debugInfo.database?.tablesExist ? "Found" : "Check"}
                  </Badge>
                </div>
                {debugInfo.database?.error !== "Connected successfully" && (
                  <div className="text-sm text-destructive">{debugInfo.database?.error}</div>
                )}
              </CardContent>
            </Card>

            {/* Auth */}
            <Card>
              <CardHeader>
                <CardTitle>Authentication</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span>Auth Working:</span>
                  <Badge variant={debugInfo.auth?.working ? "default" : "destructive"}>
                    {debugInfo.auth?.working ? "Yes" : "No"}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Current User:</span>
                  <span className="text-sm">{debugInfo.auth?.user || "None"}</span>
                </div>
                {debugInfo.auth?.error !== "Auth working" && (
                  <div className="text-sm text-destructive">{debugInfo.auth?.error}</div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Debug Data</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted p-4 rounded overflow-auto">{JSON.stringify(debugInfo, null, 2)}</pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Fixes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-sm space-y-2">
              <p>
                <strong>If environment variables are missing:</strong>
              </p>
              <p>• Check that NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set</p>

              <p>
                <strong>If database connection fails:</strong>
              </p>
              <p>• Run the migration scripts (017-020) to set up the database</p>

              <p>
                <strong>If auth is not working:</strong>
              </p>
              <p>• Check Supabase project settings and RLS policies</p>

              <p>
                <strong>If you can't sign in:</strong>
              </p>
              <p>• Try creating a new account first</p>
              <p>• Check browser console for detailed error messages</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
