"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Check, CreditCard } from "lucide-react"
import { useAuth } from "@/components/auth/auth-provider"
import { useToast } from "@/hooks/use-toast"

interface BuyCreditsDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const creditPackages = [
  {
    id: "starter",
    name: "Starter Pack",
    credits: 50,
    price: 999, // $9.99 in cents
    popular: false,
  },
  {
    id: "professional",
    name: "Professional Pack",
    credits: 200,
    price: 2999, // $29.99 in cents
    popular: true,
  },
  {
    id: "studio",
    name: "Studio Pack",
    credits: 500,
    price: 5999, // $59.99 in cents
    popular: false,
  },
]

export function BuyCreditsDialog({ isOpen, onClose, onSuccess }: BuyCreditsDialogProps) {
  const [selectedPackage, setSelectedPackage] = useState(creditPackages[1])
  const [loading, setLoading] = useState(false)
  const { currentTeam } = useAuth()
  const { toast } = useToast()

  const handlePurchase = async () => {
    if (!currentTeam) return

    setLoading(true)
    try {
      const response = await fetch("/api/billing/create-payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: currentTeam.id,
          packageId: selectedPackage.id,
          amount: selectedPackage.price,
          credits: selectedPackage.credits,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || errorData.error || "Failed to generate image")
      }

      const { success } = await response.json()

      if (success) {
        toast({
          title: "Success",
          description: `${selectedPackage.credits} credits added to your account`,
        })
        onSuccess()
        onClose()
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to process payment",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Buy Credits</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {creditPackages.map((pkg) => (
            <Card
              key={pkg.id}
              className={`cursor-pointer transition-all ${
                selectedPackage.id === pkg.id ? "ring-2 ring-primary" : "hover:shadow-md"
              }`}
              onClick={() => setSelectedPackage(pkg)}
            >
              <CardContent className="p-4 text-center">
                {pkg.popular && <Badge className="mb-2">Most Popular</Badge>}
                <h3 className="font-semibold mb-2">{pkg.name}</h3>
                <div className="text-2xl font-bold mb-1">{pkg.credits} credits</div>
                <div className="text-lg text-muted-foreground mb-3">${(pkg.price / 100).toFixed(2)}</div>
                <div className="text-sm text-muted-foreground">
                  ${(pkg.price / 100 / pkg.credits).toFixed(3)} per credit
                </div>
                {selectedPackage.id === pkg.id && <Check className="w-5 h-5 mx-auto mt-2 text-primary" />}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">What you get:</h4>
            <ul className="text-sm space-y-1">
              <li>• Generate scene concept images</li>
              <li>• Create character reference sheets</li>
              <li>• AI-powered visual consistency</li>
              <li>• Team collaboration features</li>
            </ul>
          </div>

          <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-start gap-2">
              <div className="text-sm">
                <p className="font-medium text-blue-900 dark:text-blue-100">Demo Mode</p>
                <p className="text-blue-700 dark:text-blue-300">
                  This is a demo purchase - credits will be added instantly for testing purposes.
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent" disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handlePurchase} disabled={loading} className="flex-1">
              <CreditCard className="w-4 h-4 mr-2" />
              {loading ? "Processing..." : `Buy ${selectedPackage.credits} Credits`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
