import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

test('guest and account storage keep profiles, groups and chats in their own keys', async (t) => {
  const values = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const { module: { readDemo, saveDemo } } = await runnerImport('/src/data/storage.ts')
  const message = (text) => ({ id: text, author: 'me', text, createdAt: 1 })
  values.set('stuk:demo:v1', JSON.stringify({
    matches: ['bohdan'], messages: { bohdan: ['Старе демо'] },
  }))
  const guest = readDemo()
  assert.equal(guest.messages['person:bohdan'][0].text, 'Старе демо')
  assert.deepEqual(readDemo('account-a').messages, {})
  saveDemo(guest)
  const guestSnapshot = values.get('stuk:demo:v2')

  const a = readDemo('account-a')
  a.profile.name = 'Серверне ім’я'
  a.profile.studyCityId = 'UA80000000000093317'
  a.profile.major = 'Локальна спеціальність'
  a.groups.push({ ...a.groups[0], id: 'account-a-group', name: 'Приватна група А' })
  a.messages['person:bohdan'] = [message('Чат А')]
  saveDemo(a, 'account-a')

  const b = readDemo('account-b')
  assert.equal(b.profile.major, '')
  assert.equal(b.groups.some(({ id }) => id === 'account-a-group'), false)
  assert.deepEqual(b.messages, {})
  b.messages['person:bohdan'] = [message('Чат Б')]
  saveDemo(b, 'account-b')

  const restored = readDemo('account-a')
  assert.equal(restored.profile.name, '')
  assert.equal(restored.profile.studyCityId, undefined)
  assert.equal(restored.profile.major, 'Локальна спеціальність')
  assert.equal(restored.groups.some(({ id }) => id === 'account-a-group'), true)
  assert.equal(restored.messages['person:bohdan'][0].text, 'Чат А')
  assert.equal(readDemo('account-b').messages['person:bohdan'][0].text, 'Чат Б')
  assert.equal(values.get('stuk:demo:v2'), guestSnapshot)
})
