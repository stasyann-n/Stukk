import { locationFit, type getCompatibility } from './compatibility'
import { money } from './demo'
import { criteria, household, living, rhythm, type Prompt } from './questions'
import type { Question, Student, StudentProfile } from '../types/demo'

type Fit = ReturnType<typeof getCompatibility>
export type Candidate = { student: Student; fit: Fit }
export type Filter = 'all' | 'match' | 'different' | 'important'

type Field = {
  label: string
  criterion?: string
  value: (profile: StudentProfile) => string | undefined
}

const monthFormat = new Intl.DateTimeFormat('uk-UA', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const collator = new Intl.Collator('uk')
const list = (items: string[]) => [...items].sort(collator.compare).join(', ')

export function housingSummary({ targetCity, budget }: StudentProfile) {
  return [targetCity, budget > 0 && money(budget)].filter(Boolean).join(' · ')
}

const city: Field = { label: 'Бажане місто', criterion: criteria.location, value: ({ targetCity }) => targetCity }
const housing: Field[] = [
  { label: 'Бюджет на місяць', criterion: criteria.budget, value: ({ budget }) => budget > 0 ? money(budget) : undefined },
  city,
  { label: 'Райони', criterion: criteria.location, value: ({ districts }) => list(districts) },
  { label: 'Заселення', criterion: 'Заселення', value: ({ moveIn }) => {
    const date = new Date(`${moveIn}-01T00:00:00Z`)
    return Number.isNaN(date.getTime()) ? undefined : monthFormat.format(date)
  } },
  { label: 'Кількість співмешканців', criterion: 'Кількість співмешканців', value: ({ roommates }) => roommates > 0 ? String(roommates) : undefined },
]

const wishes: Field[] = [
  { label: 'Інтереси', criterion: 'Інтереси', value: ({ interests }) => list(interests) },
  { label: 'Для мене принципово', value: ({ priorities }) => list(priorities.map((item) => criteria[item])) },
  { label: 'Побажання до співмешканців', value: ({ ideal }) => ideal.trim() },
]

// Compatibility exposes one result per topic, sometimes covering several answers.
const prompts: Record<Question, [string, string?]> = {
  wake: ['Підйом', criteria.sleep], sleep: ['Сон', criteria.sleep], study: ['Навчання поза парами'],
  clean: ['Прибирання', criteria.house], dishes: ['Посуд', criteria.house],
  cook: ['Готування', criteria.house], chores: ['Розподіл обов’язків', criteria.house],
  guests: ['Частота візитів', criteria.guests], overnight: ['Гості з ночівлею', criteria.guests],
  smoking: ['Куріння', 'Куріння'], acceptSmoking: ['Ставлення до куріння', 'Куріння'],
  pets: ['Домашні тварини', criteria.pets], social: ['Спілкування', 'Спілкування'],
}

function answers(questions: Prompt[]): Field[] {
  return questions.map(({ key, options }) => {
    const [label, criterion] = prompts[key]
    return { label, criterion, value: ({ answers }) => options[answers[key] ?? -1] }
  })
}

const withGuests = ({ key }: Prompt) => ['guests', 'overnight', 'social'].includes(key)
const sections = [
  { title: 'Бюджет і місце проживання', fields: housing },
  { title: 'Режим дня', fields: answers(rhythm) },
  { title: 'Побутові звички', fields: answers(household) },
  { title: 'Гості та спілкування', fields: answers(living.filter(withGuests)) },
  { title: 'Куріння й домашні тварини', fields: answers(living.filter((item) => !withGuests(item))) },
  { title: 'Інтереси й побажання', fields: wishes },
]

type Relation = 'match' | 'different' | 'unknown'

function compareAnswer(field: Field, mine: StudentProfile, other: StudentProfile): Relation {
  const left = field.value(mine)
  const right = field.value(other)
  if (!left || !right) return 'unknown'
  if (field.criterion === criteria.location) {
    const cityFit = locationFit(mine, other.targetCity, [], other.targetCityId)
    if (cityFit === undefined) return 'unknown'
    if (cityFit === 0) return 'different'
    if (field === city) return 'match'
  }
  return left.toLocaleLowerCase('uk') === right.toLocaleLowerCase('uk') ? 'match' : 'different'
}

export function comparisonSections(profile: StudentProfile, candidates: Candidate[], filter: Filter) {
  return sections.map(({ title, fields }) => {
    const rows = fields.map((field) => {
      const cells = candidates.map(({ student, fit }) => ({
        student, value: field.value(student), relation: compareAnswer(field, profile, student),
        topic: fit.rows.find(({ label }) => label === field.criterion),
      })).filter(({ topic, relation }) => filter === 'all' || filter === relation || (filter === 'important' && topic?.blocking))
      return { label: field.label, mine: field.value(profile), cells }
    }).filter(({ cells }) => cells.length)
    return { title, rows }
  }).filter(({ rows }) => rows.length)
}

export type ComparisonRow = ReturnType<typeof comparisonSections>[number]['rows'][number]

const questions: Record<string, string> = {
  [criteria.budget]: 'Яку суму кожен може платити разом із комунальними?',
  [criteria.location]: 'Де саме ви обоє готові шукати житло?',
  [criteria.sleep]: 'О котрій годині вдома має бути тихо?',
  [criteria.house]: 'Як поділимо прибирання й миття посуду?',
  [criteria.guests]: 'Як часто можна кликати друзів і чи можна їм ночувати?',
  'Куріння': 'Які обмеження щодо куріння важливі для кожного з вас?',
  [criteria.pets]: 'Чи готові обоє жити з твариною?',
  'Спілкування': 'Скільки часу хочемо проводити разом?',
  'Кількість співмешканців': 'Скільки людей житиме у квартирі?',
  'Заселення': 'З якого місяця обом зручно платити за житло?',
  'Інтереси': 'Що було б цікаво робити разом?',
}

const fields = sections.flatMap((section) => section.fields)

function sharedPoint(profile: StudentProfile, student: StudentProfile, matches: Field[]) {
  if (matches.some((field) => field.criterion === criteria.budget)) return `Бюджет в обох — ${money(profile.budget)} на місяць.`
  const common = profile.interests.filter((interest) => student.interests.includes(interest))
  if (common.length) return `Спільні інтереси — ${list(common).toLocaleLowerCase('uk')}.`
  if (matches.includes(city)) return `Ви шукаєте житло в одному місті (${profile.targetCity}).`
  const first = matches[0]
  if (first?.criterion === 'Кількість співмешканців') return 'У вас однакові побажання щодо кількості співмешканців.'
  return first && `«${first.label}» — в обох «${first.value(profile)}».`
}

function difference(profile: StudentProfile, student: StudentProfile, field: Field) {
  if (field.criterion === criteria.budget) {
    const delta = student.budget - profile.budget
    return `Бюджет на ${money(Math.abs(delta))} ${delta > 0 ? 'більший' : 'менший'} за твій.`
  }
  if (field === city) return `Ви шукаєте житло в різних містах — ${profile.targetCity} і ${student.targetCity}.`
  if (field.criterion === 'Інтереси') return 'Списки інтересів відрізняються.'
  return `${field.label} — у тебе «${field.value(profile)}», в іншій анкеті «${field.value(student)}».`
}

export function comparisonSummary(profile: StudentProfile, { student, fit }: Candidate) {
  const blocking = fit.rows.filter((row) => row.blocking).map((row) => row.label)
  const comparable = fields.filter((field) =>
    fit.rows.some((topic) => topic.label === field.criterion && topic.score !== null && !topic.blocking))
  const matches = comparable.filter((field) => compareAnswer(field, profile, student) === 'match')
  const differing = comparable.filter((field) => compareAnswer(field, profile, student) === 'different')
  // Rank only actual differences, using the existing per-topic scores.
  const topics = fit.rows.filter((row) => row.score !== null && differing.some((field) => field.criterion === row.label))
    .sort((a, b) => Number(a.score) - Number(b.score))
  const highlight = differing.find((field) => field.criterion === topics[0]?.label)
  const discussion = blocking[0] ?? topics[0]?.label ?? fit.rows.find(({ score }) => score === null)?.label
  return {
    strength: sharedPoint(profile, student, matches),
    difference: highlight && difference(profile, student, highlight),
    blocking,
    question: questions[discussion ?? ''] ?? 'Які правила спільного життя варто узгодити до переїзду?',
  }
}
