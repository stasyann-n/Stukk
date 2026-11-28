import type { Apartment, Candidate, Cleanliness, Filter, GuestFrequency, Preferences, Schedule } from '../types/demo'

export const housing = {
  city: 'Київ',
  roomCount: 2,
  rentShares: 2,
  moveIn: 'з вересня',
  metroFilterMinutes: 10,
  priceFilterLimit: 8500,
  minBudget: 4000,
  maxBudget: 18000,
  budgetStep: 500,
}

const roomNames: Record<number, { title: string; object: string }> = {
  1: { title: 'Однокімнатна', object: 'однокімнатну' },
  2: { title: 'Двокімнатна', object: 'двокімнатну' },
  3: { title: 'Трикімнатна', object: 'трикімнатну' },
  4: { title: 'Чотирикімнатна', object: 'чотирикімнатну' },
}

export const roomName = roomNames[housing.roomCount] ?? {
  title: `${housing.roomCount}-кімнатна`,
  object: `${housing.roomCount}-кімнатну квартиру`,
}

export const defaultPreferences: Preferences = {
  schedule: 'late',
  cleanliness: 4,
  guests: 'sometimes',
  smokeFree: true,
  catAllowed: false,
  budget: 9000,
}

export const schedules: Record<Schedule, string> = {
  early: 'Жайворонок',
  late: 'Сова',
  flexible: 'По-різному',
}

export const guests: Record<GuestFrequency, string> = {
  rare: 'Рідко',
  sometimes: 'Іноді',
  often: 'Часто',
}

export const cleanlinessLevels: readonly Cleanliness[] = [1, 2, 3, 4, 5]

const number = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 })

export function money(value: number) {
  return `${number.format(value)} ₴`
}

export const apartmentFilters: Record<Filter, string> = {
  all: 'Усі',
  metro: 'Біля метро',
  furnished: 'З меблями',
  budget: `До ${money(housing.priceFilterLimit)}`,
}

export const candidates: readonly [Candidate, ...Candidate[]] = [
  {
    id: 'solomiia',
    name: 'Соломія',
    withName: 'Соломією',
    age: 19,
    subject: 'Журналістика',
    year: 2,
    studentLabel: 'Студентка',
    tone: 'coral',
    schedule: 'early',
    cleanliness: 4,
    guests: 'sometimes',
    smokes: false,
    hasCat: false,
    acceptsSchedules: ['early', 'late'],
    preferredCleanliness: 5,
    preferredGuests: 'rare',
    targetRent: 9000,
    reciprocates: true,
    bio: 'Вчуся на журналістиці, ввечері пишу й читаю. Вдома люблю тишу, а раз на тиждень ми готуємо вечерю разом.',
    interests: ['Книги', 'Готування', 'Йога', 'Подкасти'],
  },
  {
    id: 'maksym',
    name: 'Максим',
    withName: 'Максимом',
    age: 20,
    subject: 'Комп’ютерні науки',
    year: 3,
    studentLabel: 'Студент',
    tone: 'lavender',
    schedule: 'late',
    cleanliness: 3,
    guests: 'often',
    smokes: false,
    hasCat: true,
    acceptsSchedules: ['late', 'flexible'],
    preferredCleanliness: 3,
    preferredGuests: 'often',
    targetRent: 8500,
    reciprocates: false,
    bio: 'Після пар люблю настільні ігри й готую каву. Шукаю сусіда, якому комфортно жити з котом.',
    interests: ['Настільні ігри', 'Кава', 'Музика'],
  },
  {
    id: 'daryna',
    name: 'Дарина',
    withName: 'Дариною',
    age: 21,
    subject: 'Архітектура',
    year: 4,
    studentLabel: 'Студентка',
    tone: 'lime',
    schedule: 'flexible',
    cleanliness: 5,
    guests: 'rare',
    smokes: false,
    hasCat: false,
    acceptsSchedules: ['early', 'flexible'],
    preferredCleanliness: 4,
    preferredGuests: 'sometimes',
    targetRent: 10000,
    reciprocates: false,
    bio: 'Малюю, збираю кімнатні рослини й ціную тихі вечори. Люблю, коли вдома є місце для спільної вечері.',
    interests: ['Малювання', 'Рослини', 'Дизайн'],
  },
]

export const apartments: readonly [Apartment, ...Apartment[]] = [
  { id: 'near-metro', area: 56, rent: 9000, metroMinutes: 7, furnished: true, tone: 'lime' },
  { id: 'quiet-home', area: 48, rent: 8500, metroMinutes: 12, furnished: false, tone: 'lavender' },
]

export function filterApartments(filter: Filter) {
  switch (filter) {
    case 'metro':
      return apartments.filter((apartment) => apartment.metroMinutes <= housing.metroFilterMinutes)
    case 'furnished':
      return apartments.filter((apartment) => apartment.furnished)
    case 'budget':
      return apartments.filter((apartment) => apartment.rent <= housing.priceFilterLimit)
    default:
      return apartments
  }
}

export function findCandidate(id: string | undefined) {
  return candidates.find((candidate) => candidate.id === id)
}

export function study(candidate: Candidate) {
  return `${candidate.subject} · ${candidate.year} курс`
}
