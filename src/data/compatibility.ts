import type { Criterion, Group, Question, StudentProfile } from '../types/demo'
import { criteria } from './questions'

interface Comparison {
  label: string
  score: number | null
  explanation: string
  blocking: boolean
}

type Measure = number | undefined

function average(values: Measure[]) {
  const known = values.filter((value): value is number => value !== undefined)
  return known.length ? Math.round(known.reduce((total, value) => total + value, 0) / known.length) : undefined
}

function budgetFit(a: number, b: number) {
  return a && b ? Math.round(100 * Math.min(a, b) / Math.max(a, b)) : undefined
}

export function locationFit(a: StudentProfile, city: string, districts: string[], cityId?: string) {
  const target = a.targetCity
  if (!target || !city) return undefined
  if (a.targetCityId && cityId ? a.targetCityId !== cityId :
    target.toLocaleLowerCase('uk') !== city.toLocaleLowerCase('uk')) return 0
  return !a.districts.length || !districts.length || a.districts.some((district) => districts.includes(district)) ? 100 : 65
}

function result(rows: Comparison[], incomplete = false) {
  const scored = rows.filter((row) => row.score !== null)
  return {
    rows,
    score: average(scored.map((row) => row.score ?? undefined)) ?? null,
    partial: incomplete || scored.length < rows.length,
    blocking: rows.some((row) => row.blocking),
  }
}

export function getCompatibility(a: StudentProfile, b: StudentProfile) {
  function compare(key: Question, fits: (left: number, right: number) => Measure) {
    const left = a.answers[key]
    const right = b.answers[key]
    return left === undefined || right === undefined ? undefined : fits(left, right)
  }

  function row(key: Criterion, score: Measure, explanation: string, threshold = 70): Comparison {
    const householdConflict = (key === 'smoking' || key === 'pets') && score === 0
    const blocking = score !== undefined && score < threshold &&
      (a.priorities.includes(key) || b.priorities.includes(key) || householdConflict)
    return { label: key === 'smoking' ? 'Куріння' : criteria[key], score: score ?? null, explanation, blocking }
  }

  const distance = (left: number, right: number) => Math.max(0, 100 - 20 * Math.abs(left - right))
  const difference = (left: number, right: number) => left === right ? 100 : 65
  const time = (left: number, right: number) => left === 5 || right === 5 ? 75 : distance(left, right)
  const validSmoking = (habit: Measure, tolerance: Measure) => habit === undefined || tolerance === undefined ? undefined : habit <= tolerance ? 100 : 0
  const aRequiresNoSmoking = a.priorities.includes('smoking')
  const bRequiresNoSmoking = b.priorities.includes('smoking')
  const smoke = [
    validSmoking(a.answers.smoking, bRequiresNoSmoking ? 0 : b.answers.acceptSmoking),
    validSmoking(b.answers.smoking, aRequiresNoSmoking ? 0 : a.answers.acceptSmoking),
  ]
  const petFit = compare('pets', (left, right) => left === 3 || right === 3 ? undefined :
    (left === 0 && right === 2) || (left === 2 && right === 0) ? 0 : 100)
  const location = average([locationFit(a, b.targetCity, b.districts, b.targetCityId), locationFit(b, a.targetCity, a.districts, a.targetCityId)])
  const budget = budgetFit(a.budget, b.budget)
  const sharedInterests = a.interests.some((interest) => b.interests.includes(interest))

  const rows = [
    row('sleep', average([compare('wake', time), compare('sleep', time)]), 'Чим ближчі години підйому й сну, тим вища оцінка.'),
    row('house', average([compare('clean', distance), compare('dishes', difference), compare('cook', distance), compare('chores', difference), compare('sharing', difference)]), 'Порівнюємо прибирання, посуд, приготування їжі, розподіл обов’язків і речі.'),
    row('guests', average([compare('guests', distance), compare('overnight', distance)]), 'Порівнюємо частоту візитів і ставлення до ночівель.'),
    row('smoking', smoke.includes(0) ? 0 : average(smoke), aRequiresNoSmoking || bRequiresNoSmoking
      ? 'Вимога «Без куріння» означає, що співмешканець має не курити.'
      : 'Зіставляємо звички кожного з вимогами іншого.'),
    row('pets', petFit, petFit === 0 ? 'Одна людина має тварину, а інша не хоче жити з тваринами.' : 'Зіставляємо наявність тварини та готовність жити з нею.'),
    row('budget', budget, 'Менший місячний бюджет у частках від більшого.'),
    row('location', location, 'Враховуємо бажане місто та перетин районів.'),
    { label: 'Спілкування', score: compare('social', difference) ?? null, explanation: 'Порівнюємо очікування від спільного часу.', blocking: false },
    { label: 'Кількість співмешканців', score: a.roommates && b.roommates ? distance(a.roommates, b.roommates) : null, explanation: 'Порівнюємо бажаний розмір компанії.', blocking: false },
    { label: 'Заселення', score: a.moveIn && b.moveIn ? (a.moveIn === b.moveIn ? 100 : 60) : null, explanation: 'Зіставляємо бажаний місяць заселення.', blocking: false },
    { label: 'Інтереси', score: a.interests.length && b.interests.length ? (sharedInterests ? 100 : 65) : null, explanation: 'Спільне хобі може бути приводом познайомитися.', blocking: false },
  ]
  const essentials: Question[] = ['wake', 'sleep', 'clean', 'dishes', 'cook', 'chores', 'sharing', 'guests',
    'overnight', 'smoking', 'acceptSmoking', 'pets', 'social']
  return result(rows, essentials.some((key) => a.answers[key] === undefined || b.answers[key] === undefined))
}

export function getGroupCompatibility(profile: StudentProfile, group: Group) {
  const location = locationFit(profile, group.city, group.districts, group.cityId)
  const budget = profile.budget ? Math.min(100, Math.round(100 * profile.budget / group.budget)) : undefined
  const size = profile.roommates ? Math.max(0, 100 - 20 * Math.abs(profile.roommates - group.capacity + 1)) : undefined
  return result([
    { label: criteria.location, score: location ?? null, explanation: 'Порівнюємо місто й райони групи з твоїми побажаннями.', blocking: profile.priorities.includes('location') && location !== undefined && location < 70 },
    { label: criteria.budget, score: budget ?? null, explanation: 'Оцінюємо, чи покриває твій бюджет внесок на людину.', blocking: profile.priorities.includes('budget') && budget !== undefined && budget < 100 },
    { label: 'Кількість співмешканців', score: size ?? null, explanation: 'Зіставляємо бажаний розмір компанії з місткістю групи.', blocking: false },
  ])
}
