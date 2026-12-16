import { useState } from 'react'

// Callers supply only profiles that can still receive a knock. An account refresh
// or a knock from the list can make an earlier skip ineligible for undo.
export function useSwipeQueue<T>(
  candidates: T[], idOf: (item: T) => string, skipped: string[], restore: (id: string) => void,
) {
  const [restored, setRestored] = useState<string>()
  const eligible = new Set(candidates.map(idOf))
  const hidden = new Set(skipped)
  const last = [...skipped].reverse().find((id) => eligible.has(id))
  const visible = candidates.filter((item) => !hidden.has(idOf(item)))
  const current = visible.find((item) => idOf(item) === restored) ?? visible[0]
  const next = visible.find((item) => item !== current)

  return {
    current, next, restored: Boolean(current && idOf(current) === restored),
    undo: last ? () => { setRestored(last); restore(last) } : undefined,
    reset: () => setRestored(undefined),
  }
}
