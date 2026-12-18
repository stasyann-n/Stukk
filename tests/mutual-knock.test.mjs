import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const [
  { module: { getCompatibility } },
  { module: { demoProfile, emptyProfile, studentById } },
  { module: { matchDetails } },
] = await Promise.all(['compatibility', 'demo', 'mutual-knock'].map((name) => runnerImport('/src/data/' + name + '.ts')))

test('the dialog uses the existing score, limits common traits and keeps warnings', () => {
  const student = studentById('solomiia')
  const details = matchDetails(demoProfile, { kind: 'demo', student })
  assert.equal(details.chat, 'chat/person/solomiia')
  assert.equal(details.name, student.name)
  assert.deepEqual(details.fit, getCompatibility(demoProfile, student))
  assert.deepEqual(details.traits, ['Однаковий режим дня', 'Без куріння', 'Готування'])
  const conflict = matchDetails(demoProfile, { kind: 'demo', student: studentById('ihor') })
  assert.equal(conflict.fit.blocking, true)
})

test('missing or flexible hours and smoking tolerance do not imply shared habits', () => {
  const incomplete = matchDetails(emptyProfile, { kind: 'demo', student: studentById('solomiia') })
  assert.equal(incomplete.fit.score, null)
  assert.deepEqual(incomplete.traits, [])
  for (const schedule of [{ wake: 1 }, { sleep: 5, wake: 5 }]) {
    const profile = { ...emptyProfile, answers: { ...schedule, smoking: 1, acceptSmoking: 1 } }
    const student = { ...profile, id: 'student', name: 'Софія' }
    const details = matchDetails(profile, { kind: 'demo', student })
    assert.equal(details.fit.partial, true)
    assert.deepEqual(details.traits, [])
  }
})

test('account matches use the confirmed room and only information shared by discovery', () => {
  const student = { display_name: 'Ірина', target_city_id: demoProfile.targetCityId }
  const match = { kind: 'account', conversationId: 'existing-room', student }
  assert.deepEqual(matchDetails(demoProfile, match), {
    name: 'Ірина', chat: 'chat/direct/existing-room', fit: null, traits: ['Спільне місто пошуку'],
  })
  assert.deepEqual(matchDetails(emptyProfile, match).traits, [])
  assert.deepEqual(matchDetails({ ...demoProfile, targetCityId: 'another-city' }, match).traits, [])
})
