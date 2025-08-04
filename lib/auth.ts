import { createClient } from "@supabase/supabase-js"
import type { User } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export type Team = {
  id: string
  name: string
  slug: string
  owner_id: string
  credits: number
  stripe_customer_id?: string
  created_at: string
  updated_at: string
}

export type TeamMember = {
  id: string
  team_id: string
  user_id: string
  role: "owner" | "admin" | "member"
  invited_by?: string
  invited_at: string
  joined_at?: string
}

export type TeamInvitation = {
  id: string
  team_id: string
  email: string
  role: "admin" | "member"
  invited_by: string
  token: string
  expires_at: string
  accepted_at?: string
  created_at: string
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    return user
  } catch (error) {
    console.error("Error getting current user:", error)
    return null
  }
}

export async function getUserTeams(userId: string): Promise<Team[]> {
  try {
    console.log("Fetching teams for user:", userId)

    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Teams query timeout")), 15000))

    const queryPromise = supabase
      .from("teams")
      .select(
        `
        *,
        team_members!inner(user_id, role, joined_at)
      `,
      )
      .eq("team_members.user_id", userId)
      .not("team_members.joined_at", "is", null)

    const { data, error } = (await Promise.race([queryPromise, timeoutPromise])) as any

    if (error) {
      console.error("Error fetching user teams:", error)

      // If teams table doesn't exist, return empty array
      if (error.code === "42P01" || error.message?.includes("teams")) {
        console.warn("Teams table missing, returning empty array")
        return []
      }

      throw new Error(`Failed to fetch teams: ${error.message}`)
    }

    console.log("Fetched teams data:", data?.length || 0)
    return data || []
  } catch (error: any) {
    console.error("Error in getUserTeams:", error)

    if (error.message === "Teams query timeout") {
      throw new Error("Database connection is slow. Please try again.")
    }

    throw error
  }
}

export async function createTeam(name: string, slug: string, userId: string): Promise<Team> {
  const { data: team, error: teamError } = await supabase
    .from("teams")
    .insert({
      name,
      slug,
      owner_id: userId,
      credits: 100, // Give new teams some credits
    })
    .select()
    .single()

  if (teamError) throw teamError

  // Add owner as team member
  const { error: memberError } = await supabase.from("team_members").insert({
    team_id: team.id,
    user_id: userId,
    role: "owner",
    joined_at: new Date().toISOString(),
  })

  if (memberError) throw memberError

  return team
}

export async function getTeamCredits(teamId: string): Promise<number> {
  try {
    const { data, error } = await supabase.from("teams").select("credits").eq("id", teamId).single()

    if (error) {
      console.error("Error fetching team credits:", error)
      return 0
    }
    return data?.credits || 0
  } catch (error) {
    console.error("Error in getTeamCredits:", error)
    return 0
  }
}

export async function deductCredits(
  teamId: string,
  userId: string,
  action: string,
  resourceId?: string,
): Promise<boolean> {
  try {
    const creditsToDeduct = 1 // 1 credit per image generation

    // Check current credits
    const currentCredits = await getTeamCredits(teamId)
    if (currentCredits < creditsToDeduct) {
      return false
    }

    // Deduct credits and log usage
    const { error: updateError } = await supabase
      .from("teams")
      .update({ credits: currentCredits - creditsToDeduct })
      .eq("id", teamId)

    if (updateError) throw updateError

    // Log usage
    const { error: logError } = await supabase.from("usage_logs").insert({
      team_id: teamId,
      user_id: userId,
      action,
      credits_used: creditsToDeduct,
      resource_id: resourceId,
    })

    if (logError) {
      console.error("Error logging usage:", logError)
      // Don't fail the whole operation if logging fails
    }

    return true
  } catch (error) {
    console.error("Error in deductCredits:", error)
    return false
  }
}
