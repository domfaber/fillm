import * as fal from "@fal-ai/serverless-client"

// Configure Fal client
fal.config({
  credentials: process.env.FAL_KEY,
})

export async function generateImage(prompt: string): Promise<string> {
  try {
    console.log("Generating image with prompt:", prompt)

    const result = await fal.subscribe("fal-ai/flux/schnell", {
      input: {
        prompt: prompt,
        image_size: "landscape_16_9",
        num_inference_steps: 4,
        num_images: 1,
        enable_safety_checker: true,
      },
    })

    console.log("Fal AI response:", result)

    // Check if result has the expected structure
    if (result && result.data && result.data.images && result.data.images.length > 0) {
      const imageUrl = result.data.images[0].url
      console.log("Generated image URL:", imageUrl)
      return imageUrl
    }

    // Fallback: check alternative response structure
    if (result && result.images && result.images.length > 0) {
      const imageUrl = result.images[0].url
      console.log("Generated image URL (alternative structure):", imageUrl)
      return imageUrl
    }

    console.error("Unexpected response structure:", result)
    throw new Error("No image URL found in response")
  } catch (error) {
    console.error("Error in generateImage:", error)
    throw new Error(`Image generation failed: ${error.message}`)
  }
}
