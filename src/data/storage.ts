import { apartmentFilters, candidates, cleanlinessLevels, defaultPreferences, guests, housing, schedules } from './demo'
import type { DemoState, Preferences } from '../types/demo'

const storageKey = 'stuk:demo:v1'

const initialState: DemoState = {
  preferences: defaultPreferences,
  candidateIndex: 0,
  savedIds: [],
  knockedIds: [],
  matches: [],
  messages: {},
  apartmentFilter: 'all',
}

function candidateIds(value: unknown): string[] {
  return Array.isArray(value)
    ? candidates.map(({ id }) => id).filter((id) => value.includes(id))
    : []
}

function readPreferences(saved: Partial<Preferences> | undefined): Preferences {
  const { schedule, cleanliness, guests: frequency, smokeFree, catAllowed, budget } = saved ?? {}

  return {
    schedule: typeof schedule === 'string' && Object.hasOwn(schedules, schedule) ? schedule : defaultPreferences.schedule,
    cleanliness: cleanliness && cleanlinessLevels.includes(cleanliness) ? cleanliness : defaultPreferences.cleanliness,
    guests: typeof frequency === 'string' && Object.hasOwn(guests, frequency) ? frequency : defaultPreferences.guests,
    smokeFree: typeof smokeFree === 'boolean' ? smokeFree : defaultPreferences.smokeFree,
    catAllowed: typeof catAllowed === 'boolean' ? catAllowed : defaultPreferences.catAllowed,
    budget: typeof budget === 'number' && budget >= housing.minBudget && budget <= housing.maxBudget
      ? budget
      : defaultPreferences.budget,
  }
}

export function readDemo(): DemoState {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<DemoState> | null
    if (!saved) return initialState

    const messages: DemoState['messages'] = {}
    for (const { id } of candidates) {
      const thread = saved.messages?.[id]
      if (Array.isArray(thread)) messages[id] = thread.filter((message) => typeof message === 'string')
    }

    const { candidateIndex, apartmentFilter } = saved
    return {
      preferences: readPreferences(saved.preferences),
      candidateIndex: typeof candidateIndex === 'number' && Number.isInteger(candidateIndex) &&
        candidateIndex >= 0 && candidateIndex < candidates.length ? candidateIndex : 0,
      savedIds: candidateIds(saved.savedIds),
      knockedIds: candidateIds(saved.knockedIds),
      matches: candidateIds(saved.matches).filter((id) => candidates.some((candidate) => candidate.id === id && candidate.reciprocates)),
      messages,
      apartmentFilter: typeof apartmentFilter === 'string' && Object.hasOwn(apartmentFilters, apartmentFilter) ? apartmentFilter : 'all',
    }
  } catch {
    return initialState
  }
}

export function saveDemo(state: DemoState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    // The current session still works when storage is disabled or full.
  }
}
