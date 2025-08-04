import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { teamId, packageId, amount, credits } = await request.json()

    // 1. Get current credits
    const { data: teamData, error: teamError } = await supabase
      .from("teams")
      .select("credits")
      .eq("id", teamId)
      .single()

    if (teamError) throw teamError

    const newCredits = (teamData?.credits ?? 0) + credits

    // 2. Update credits
    const { error: updateError } = await supabase.from("teams").update({ credits: newCredits }).eq("id", teamId)

    if (updateError) throw updateError

    // 3. Log the billing transaction
    const { error: logError } = await supabase.from("billing_transactions").insert({
      team_id: teamId,
      amount,
      credits_purchased: credits,
      status: "completed",
      completed_at: new Date().toISOString(),
      stripe_payment_intent_id: "demo_intent_" + packageId,
    })

    if (logError) throw logError

    return NextResponse.json({
      success: true,
    })
  } catch (error) {
    console.error("Error creating payment intent:", error)
    return NextResponse.json({ error: "Failed to create payment intent" }, { status: 500 })
  }
}
