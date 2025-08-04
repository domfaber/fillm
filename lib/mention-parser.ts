import type { Character, FilmSettings } from "./supabase"

/**
 * Parse @ mentions from text and return referenced characters
 */
export function parseMentions(text: string, characters: Character[]): Character[] {
  const mentionRegex = /@(\w+)/g
  const mentions = []
  let match

  while ((match = mentionRegex.exec(text)) !== null) {
    const mentionName = match[1]
    const character = characters.find((char) => char.name.toLowerCase() === mentionName.toLowerCase())
    if (character && !mentions.find((m) => m.id === character.id)) {
      mentions.push(character)
    }
  }

  return mentions
}

/**
 * Generate enhanced prompt with character details and global film aesthetics
 */
export function generateEnhancedPrompt(
  title: string,
  description: string,
  location?: string,
  timeOfDay?: string,
  characters: Character[] = [],
  mentionedCharacters: Character[] = [],
  filmSettings?: FilmSettings,
): string {
  let prompt = `Cinematic film scene: ${title}. ${description}.`

  // Add mentioned character details
  if (mentionedCharacters.length > 0) {
    const characterDetails = mentionedCharacters.map((char) => `${char.name}: ${char.description}`).join(". ")
    prompt += ` Characters in scene: ${characterDetails}.`
  }

  // Add additional selected characters not mentioned in description
  const additionalCharacters = characters.filter((char) => !mentionedCharacters.find((mc) => mc.id === char.id))

  if (additionalCharacters.length > 0) {
    const additionalNames = additionalCharacters.map((char) => char.name).join(", ")
    prompt += ` Also featuring: ${additionalNames}.`
  }

  // Add scene context
  if (location) {
    prompt += ` Location: ${location}.`
  }

  if (timeOfDay) {
    prompt += ` Time: ${timeOfDay}.`
  }

  // Add global film aesthetics and style
  if (filmSettings) {
    if (filmSettings.aesthetic_instructions) {
      prompt += ` ${filmSettings.aesthetic_instructions}.`
    }

    if (filmSettings.visual_style) {
      prompt += ` Visual style: ${filmSettings.visual_style}.`
    }

    if (filmSettings.color_palette) {
      prompt += ` Color palette: ${filmSettings.color_palette}.`
    }

    if (filmSettings.mood) {
      prompt += ` Mood: ${filmSettings.mood}.`
    }

    if (filmSettings.genre) {
      prompt += ` Genre: ${filmSettings.genre}.`
    }

    if (filmSettings.time_period) {
      prompt += ` Time period: ${filmSettings.time_period}.`
    }

    if (filmSettings.additional_notes) {
      prompt += ` Additional notes: ${filmSettings.additional_notes}.`
    }
  }

  // Add cinematic quality modifiers
  prompt += " Professional cinematography, realistic lighting, film quality."

  return prompt
}

/**
 * Generate character reference prompt with global film aesthetics
 */
export function generateCharacterPrompt(character: Character, filmSettings?: FilmSettings): string {
  let prompt = `Professional film character portrait: ${character.name}. ${character.description}. Cinematic lighting, realistic, high quality photography.`

  // Add global film aesthetics
  if (filmSettings) {
    if (filmSettings.aesthetic_instructions) {
      prompt += ` ${filmSettings.aesthetic_instructions}.`
    }

    if (filmSettings.visual_style) {
      prompt += ` Visual style: ${filmSettings.visual_style}.`
    }

    if (filmSettings.color_palette) {
      prompt += ` Color palette: ${filmSettings.color_palette}.`
    }

    if (filmSettings.genre) {
      prompt += ` Genre: ${filmSettings.genre}.`
    }

    if (filmSettings.time_period) {
      prompt += ` Time period: ${filmSettings.time_period}.`
    }
  }

  // Add realistic quality modifiers
  prompt += " Professional portrait photography, realistic, detailed."

  return prompt
}
