import type { Candidate, GuestFrequency, Preferences } from '../types/demo'

const guestOrder: Record<GuestFrequency, number> = { rare: 0, sometimes: 1, often: 2 }

export function getCompatibility(preferences: Preferences, candidate: Candidate) {
  const schedule = candidate.acceptsSchedules.includes(preferences.schedule) ? 100 : 80
  const smokingPenalty = preferences.smokeFree && candidate.smokes ? 30 : 0
  const catPenalty = !preferences.catAllowed && candidate.hasCat ? 20 : 0
  const cleanliness = Math.max(
    0,
    100 - 10 * Math.abs(preferences.cleanliness - candidate.preferredCleanliness) - smokingPenalty - catPenalty,
  )
  const guests = 100 - 20 * Math.abs(guestOrder[preferences.guests] - guestOrder[candidate.preferredGuests])
  const budget = Math.min(100, Math.round(100 * preferences.budget / candidate.targetRent))

  return {
    total: Math.floor((schedule + cleanliness + guests + budget) / 4),
    breakdown: [
      { label: 'Режим дня', value: schedule },
      { label: 'Чистота', value: cleanliness },
      { label: 'Гості', value: guests },
      { label: 'Бюджет', value: budget },
    ],
  }
}
