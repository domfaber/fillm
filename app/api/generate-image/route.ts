import { type NextRequest, NextResponse } from "next/server"
import { generateImage } from "@/lib/fal-client"

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json()

    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return NextResponse.json({ error: "Valid prompt is required" }, { status: 400 })
    }

    console.log("API: Generating image for prompt:", prompt)

    const imageUrl = await generateImage(prompt.trim())

    console.log("API: Generated image URL:", imageUrl)

    return NextResponse.json({ imageUrl })
  } catch (error) {
    console.error("API Error generating image:", error)
    return NextResponse.json(
      {
        error: "Failed to generate image",
        details: error.message,
      },
      { status: 500 },
    )
  }
}
