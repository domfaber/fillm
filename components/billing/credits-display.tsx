"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Coins, Plus } from "lucide-react"
import { useAuth } from "@/components/auth/auth-provider"
import { getTeamCredits } from "@/lib/auth"
import { BuyCreditsDialog } from "./buy-credits-dialog"

export function CreditsDisplay() {
  const { currentTeam } = useAuth()
  const [credits, setCredits] = useState(0)
  const [showBuyDialog, setShowBuyDialog] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (currentTeam) {
      loadCredits()
    }
  }, [currentTeam])

  const loadCredits = async () => {
    if (!currentTeam) return

    setLoading(true)
    try {
      const teamCredits = await getTeamCredits(currentTeam.id)
      setCredits(teamCredits)
    } catch (error) {
      console.error("Error loading credits:", error)
      setCredits(0)
    } finally {
      setLoading(false)
    }
  }

  if (!currentTeam) return null

  const getCreditsColor = () => {
    if (credits > 10) return "default"
    if (credits > 0) return "secondary"
    return "destructive"
  }

  const getCreditsText = () => {
    if (credits > 10) return "Good"
    if (credits > 0) return "Low"
    return "Empty"
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowBuyDialog(true)}
          disabled={loading}
          className="flex items-center gap-2"
        >
          <Coins className="w-4 h-4" />
          <span className="font-medium">{loading ? "..." : credits}</span>
          <Badge variant={getCreditsColor()} className="text-xs px-1.5 py-0.5">
            {getCreditsText()}
          </Badge>
        </Button>

        {credits === 0 && (
          <Button
            size="sm"
            onClick={() => setShowBuyDialog(true)}
            disabled={loading}
            className="flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            Buy Credits
          </Button>
        )}
      </div>

      <BuyCreditsDialog isOpen={showBuyDialog} onClose={() => setShowBuyDialog(false)} onSuccess={loadCredits} />
    </>
  )
}
