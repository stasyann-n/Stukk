import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const [
  { module: { getCompatibility } },
  { module: { emptyProfile } },
] = await Promise.all([runnerImport('/src/data/compatibility.ts'), runnerImport('/src/data/demo.ts')])

function profile(answers, priorities = []) {
  return { ...emptyProfile, answers, priorities }
}

function smokingResult(a, b) {
  return getCompatibility(a, b).rows.find(({ label }) => label === 'Куріння')
}

test('the no-smoking priority overrides a permissive answer in either direction', () => {
  const strict = profile({ smoking: 0, acceptSmoking: 2 }, ['smoking'])
  for (const smoking of [1, 2]) {
    const smoker = profile({ smoking, acceptSmoking: 2 })
    for (const [a, b] of [[strict, smoker], [smoker, strict]]) {
      const row = smokingResult(a, b)
      assert.equal(row.score, 0)
      assert.equal(row.blocking, true)
    }
  }
})

test('without the priority, compatibility uses the recorded tolerance', () => {
  const outdoors = profile({ smoking: 1, acceptSmoking: 2 })
  assert.equal(smokingResult(profile({ smoking: 0, acceptSmoking: 1 }), outdoors).score, 100)
  assert.equal(smokingResult(profile({ smoking: 0, acceptSmoking: 0 }), outdoors).blocking, true)
})

test('the priority accepts a nonsmoker and does not assume an unanswered habit', () => {
  const strict = profile({}, ['smoking'])
  assert.equal(smokingResult(strict, profile({ smoking: 0 })).score, 100)
  const unknown = smokingResult(strict, profile({}))
  assert.equal(unknown.score, null)
  assert.equal(unknown.blocking, false)
})
