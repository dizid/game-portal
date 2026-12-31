// Reads the game list from the portal store (the single source of truth)
import { readFileSync } from 'fs'

const STORE = new URL('../../apps/portal/src/stores/games.ts', import.meta.url)

// A quoted TypeScript string, allowing escaped quotes and either quote style
const STRING = `('(?:\\\\.|[^'\\\\])*'|"(?:\\\\.|[^"\\\\])*")`
// g(id, slug, title, description, category, ...)
const GAME_CALL = new RegExp(`\\bg\\(${Array(5).fill(STRING).join(',\\s*')}`, 'g')

const unquote = (text) => text.slice(1, -1).replace(/\\(.)/g, '$1')

export function readGames() {
  const source = readFileSync(STORE, 'utf-8')
  return [...source.matchAll(GAME_CALL)].map((match) => {
    const [, slug, title, description, category] = match.slice(1).map(unquote)
    return { slug, title, description, category }
  })
}
