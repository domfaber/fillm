"use client"

import type React from "react"

import { useState, useRef, useCallback } from "react"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User } from "lucide-react"
import type { Character } from "@/lib/supabase"

interface MentionTextareaProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  characters: Character[]
  rows?: number
  className?: string
}

export function MentionTextarea({
  value,
  onChange,
  placeholder,
  characters,
  rows = 4,
  className,
}: MentionTextareaProps) {
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestions, setSuggestions] = useState<Character[]>([])
  const [mentionQuery, setMentionQuery] = useState("")
  const [suggestionPosition, setSuggestionPosition] = useState({ top: 0, left: 0 })
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleTextChange = useCallback(
    (newValue: string) => {
      onChange(newValue)

      const textarea = textareaRef.current
      if (!textarea) return

      const cursorPos = textarea.selectionStart || 0
      const textBeforeCursor = newValue.substring(0, cursorPos)
      const mentionMatch = textBeforeCursor.match(/@(\w*)$/)

      if (mentionMatch) {
        const query = mentionMatch[1].toLowerCase()
        setMentionQuery(query)

        const filteredCharacters = characters.filter((char) => char.name.toLowerCase().includes(query))

        setSuggestions(filteredCharacters)
        setShowSuggestions(filteredCharacters.length > 0)

        // Calculate position for suggestions dropdown
        const rect = textarea.getBoundingClientRect()
        const textLines = textBeforeCursor.split("\n")
        const currentLine = textLines.length - 1

        const lineHeight = 24

        setSuggestionPosition({
          top: (currentLine + 1) * lineHeight + 8,
          left: 8,
        })
      } else {
        setShowSuggestions(false)
        setSuggestions([])
        setMentionQuery("")
      }
    },
    [onChange, characters],
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (showSuggestions && suggestions.length > 0) {
        if (e.key === "Escape") {
          setShowSuggestions(false)
          e.preventDefault()
          return
        }

        if (e.key === "Enter" && suggestions.length > 0) {
          e.preventDefault()
          insertMention(suggestions[0])
          return
        }
      }
    },
    [showSuggestions, suggestions],
  )

  const insertMention = useCallback(
    (character: Character) => {
      const textarea = textareaRef.current
      if (!textarea) return

      const cursorPos = textarea.selectionStart || 0
      const textBeforeCursor = value.substring(0, cursorPos)
      const textAfterCursor = value.substring(cursorPos)

      // Find the @ symbol position
      const mentionStart = textBeforeCursor.lastIndexOf("@")
      const beforeMention = value.substring(0, mentionStart)
      const mention = `@${character.name}`

      const newValue = beforeMention + mention + textAfterCursor
      onChange(newValue)

      setShowSuggestions(false)
      setSuggestions([])

      // Set cursor position after the mention
      setTimeout(() => {
        const newCursorPos = beforeMention.length + mention.length
        textarea.setSelectionRange(newCursorPos, newCursorPos)
        textarea.focus()
      }, 0)
    },
    [value, onChange],
  )

  return (
    <div className="relative">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => handleTextChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={rows}
        className={className}
      />

      {showSuggestions && suggestions.length > 0 && (
        <Card
          className="absolute z-50 w-64 max-h-48 overflow-y-auto border shadow-lg bg-background"
          style={{
            top: suggestionPosition.top,
            left: suggestionPosition.left,
          }}
        >
          <div className="p-2">
            <div className="text-xs text-muted-foreground mb-2">Characters</div>
            {suggestions.map((character) => (
              <div
                key={character.id}
                className="flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-muted"
                onClick={() => insertMention(character)}
              >
                <Avatar className="w-6 h-6">
                  <AvatarImage src={character.reference_image_url || "/placeholder.svg"} />
                  <AvatarFallback className="text-xs">
                    <User className="w-3 h-3" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{character.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {character.description.substring(0, 50)}...
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
