import type { DemoState } from '../types/demo'
import { freshDemo, personalKey, studentById } from './demo'

const key = 'stuk:demo:v2'
const legacyKey = 'stuk:demo:v1'

export function readDemo(): DemoState {
  const defaults = freshDemo()
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<DemoState> | null
    if (parsed?.profile && Array.isArray(parsed.groups)) {
      return { ...defaults, ...parsed, step: Math.max(0, Math.min(5, Math.trunc(Number(parsed.step) || 0))),
        profile: { ...defaults.profile, ...parsed.profile } }
    }

    const legacy = JSON.parse(localStorage.getItem(legacyKey) ?? 'null') as {
      savedIds?: string[]; knockedIds?: string[]; matches?: string[]; messages?: Record<string, string[]>
    } | null
    const known = (ids: string[] = []) => Array.isArray(ids) ? ids.filter((id) => studentById(id)) : []
    const matches = known(legacy?.matches)
    const messages = Object.fromEntries(matches.map((id) => [personalKey(id), (legacy?.messages?.[id] ?? [])
      .map((text, index) => ({ id: `legacy-${index}`, author: 'me', text }))]))
    return { ...defaults, saved: known(legacy?.savedIds), outgoing: known(legacy?.knockedIds), matches, messages }
  } catch {
    return defaults
  }
}

export function saveDemo(state: DemoState) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    // Keep the current session interactive when browser storage is unavailable.
  }
}
