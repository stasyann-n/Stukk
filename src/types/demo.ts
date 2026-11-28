export type Schedule = 'early' | 'late' | 'flexible'
export type GuestFrequency = 'rare' | 'sometimes' | 'often'
export type Cleanliness = 1 | 2 | 3 | 4 | 5
export type Tone = 'lime' | 'lavender' | 'coral'

export interface Preferences {
  schedule: Schedule
  cleanliness: Cleanliness
  guests: GuestFrequency
  smokeFree: boolean
  catAllowed: boolean
  budget: number
}

export interface Candidate {
  id: string
  name: string
  withName: string
  age: number
  subject: string
  year: number
  studentLabel: string
  tone: Tone
  schedule: Schedule
  cleanliness: Cleanliness
  guests: GuestFrequency
  smokes: boolean
  hasCat: boolean
  acceptsSchedules: readonly Schedule[]
  preferredCleanliness: Cleanliness
  preferredGuests: GuestFrequency
  targetRent: number
  reciprocates: boolean
  bio: string
  interests: readonly string[]
}

export interface Apartment {
  id: string
  area: number
  rent: number
  metroMinutes: number
  furnished: boolean
  tone: Tone
}

export type Filter = 'all' | 'metro' | 'furnished' | 'budget'

export interface DemoState {
  preferences: Preferences
  candidateIndex: number
  savedIds: string[]
  knockedIds: string[]
  matches: string[]
  messages: Record<string, string[]>
  apartmentFilter: Filter
}
