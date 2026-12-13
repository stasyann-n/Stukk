import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const [
  { module: { getCompatibility } },
  { module: { demoProfile, emptyProfile, studentById } },
  { module: { comparisonSections, comparisonSummary } },
] = await Promise.all(['compatibility', 'demo', 'student-comparison'].map((name) => runnerImport('/src/data/' + name + '.ts')))

const candidate = (mine, student) => ({ student, fit: getCompatibility(mine, student) })
const rows = (mine, choices, filter) => comparisonSections(mine, choices, filter).flatMap((section) => section.rows)
const cells = (result, title) => result.find((row) => row.label === title)?.cells ?? []

test('matches and differences are per person, not a comparison between the two candidates', () => {
  const choices = ['solomiia', 'maksym'].map((id) => candidate(demoProfile, studentById(id)))
  const matches = rows(demoProfile, choices, 'match')
  const differences = rows(demoProfile, choices, 'different')
  assert.deepEqual(cells(matches, 'Бюджет на місяць').map((cell) => cell.student.id), ['maksym'])
  assert.deepEqual(cells(differences, 'Бюджет на місяць').map((cell) => cell.student.id), ['solomiia'])
  assert.equal(cells(matches, 'Підйом').length, 1)
  assert.equal(cells(differences, 'Підйом').length, 1)
  assert.deepEqual(rows(demoProfile, choices, 'important'), [])
  for (const result of [matches, differences]) {
    assert.deepEqual(cells(result, 'Заселення'), [])
    assert.deepEqual(cells(result, 'Готування'), [])
  }
  assert.match(comparisonSummary(demoProfile, choices[0]).difference, /500 ₴ менший/)
  assert.match(comparisonSummary(demoProfile, choices[1]).strength, /6\s500 ₴/)
})

test('every scored topic is linked to its answers and only blocking topics enter the important filter', () => {
  const student = studentById('andrii')
  const strict = { ...demoProfile, priorities: ['location', 'budget', 'sleep'], budget: 16000 }
  const choice = candidate(strict, student)
  const scores = choice.fit.rows
  const all = rows(strict, [choice], 'all')
  assert.deepEqual(new Set(all.flatMap(({ cells }) => cells.map((cell) => cell.topic).filter(Boolean))), new Set(scores))
  const important = rows(strict, [choice], 'important')
  const blocking = scores.filter((score) => score.blocking)
  assert.deepEqual(new Set(important.map(({ cells }) => cells[0].topic)), new Set(blocking))
  assert.deepEqual(comparisonSummary(strict, choice).blocking, blocking.map((score) => score.label))
  assert.equal(cells(important, 'Навчання поза парами').length, 0)
  assert.equal(cells(important, 'Бюджет на місяць').length, 1)
  assert.equal(cells(important, 'Куріння').length, 1)
})

test('a smoking restriction overrides tolerance even if the answer about tolerance is missing', () => {
  const strict = { ...emptyProfile, priorities: ['smoking'] }
  const other = candidate(strict, studentById('andrii'))
  assert.equal(other.fit.partial, true)
  assert.deepEqual(comparisonSummary(strict, other).blocking, ['Куріння'])
  assert.deepEqual(rows(strict, [other], 'important').map((row) => row.label), ['Куріння', 'Ставлення до куріння'])
  assert.deepEqual(rows(strict, [other], 'different'), [])
})

test('unknown answers do not produce invented scores, matches or conflicts', () => {
  const choice = candidate(emptyProfile, studentById('solomiia'))
  assert.equal(choice.fit.score, null)
  for (const filter of ['match', 'different', 'important']) assert.deepEqual(rows(emptyProfile, [choice], filter), [])
  const summary = comparisonSummary(emptyProfile, choice)
  assert.equal(summary.strength, undefined)
  assert.equal(summary.difference, undefined)
  assert.deepEqual(summary.blocking, [])
})

test('ordered sets, same-named cities with distinct IDs and a pet conflict are handled separately', () => {
  const student = studentById('maksym')
  const mine = { ...student, interests: [...student.interests].reverse(), targetCityId: 'another-city',
    answers: { ...student.answers, pets: 2 } }
  const choice = candidate(mine, student)
  const matches = rows(mine, [choice], 'match')
  assert.equal(cells(matches, 'Інтереси').length, 1)
  assert.equal(cells(matches, 'Бажане місто').length, 0)
  assert.deepEqual(rows(mine, [choice], 'important').map((row) => row.label), ['Домашні тварини'])
  assert.match(comparisonSummary(mine, choice).question, /твариною/)
})
