"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LogOut, Loader2 } from "lucide-react"
import { useAuth } from "@/components/auth/auth-provider"
import { useRouter } from "next/navigation"

export default function LogoutPage() {
  const { signOut, user } = useAuth()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signedOut, setSignedOut] = useState(false)
  const router = useRouter()

  const handleSignOut = async () => {
    setIsSigningOut(true)
    try {
      await signOut()
      setSignedOut(true)
      // Redirect to home after a short delay
      setTimeout(() => {
        router.push("/")
      }, 2000)
    } catch (error) {
      console.error("Error during sign out:", error)
      setIsSigningOut(false)
    }
  }

  // Auto sign out if user is logged in
  useEffect(() => {
    if (user && !isSigningOut && !signedOut) {
      handleSignOut()
    }
  }, [user])

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <LogOut className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <CardTitle>Already Signed Out</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">You are not currently signed in.</p>
            <Button onClick={() => router.push("/")} className="w-full">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (signedOut) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <LogOut className="w-12 h-12 mx-auto mb-4 text-green-600" />
            <CardTitle>Successfully Signed Out</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">You have been signed out successfully.</p>
            <p className="text-sm text-muted-foreground mb-4">Redirecting to home page...</p>
            <Button onClick={() => router.push("/")} className="w-full">
              Go to Home Now
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <LogOut className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <CardTitle>Sign Out</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          {isSigningOut ? (
            <div>
              <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin" />
              <p className="text-muted-foreground mb-4">Signing you out...</p>
            </div>
          ) : (
            <div>
              <p className="text-muted-foreground mb-4">Are you sure you want to sign out of your account?</p>
              <div className="flex gap-2">
                <Button onClick={handleSignOut} className="flex-1">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
                <Button variant="outline" onClick={() => router.push("/")} className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
