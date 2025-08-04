import { CharacterManager } from "@/components/character-manager"

export default function CharactersPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <CharacterManager />
      </div>
    </div>
  )
}
