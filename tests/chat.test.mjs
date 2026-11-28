import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const [{ module: { groupMessages, migrateMessages } }, { module: { groupColors, memberAccent, normalizeMemberColors } }] =
  await Promise.all([runnerImport('/src/data/messages.ts'), runnerImport('/src/data/groupColors.ts')])

const minute = 60 * 1000
const start = Date.parse('2026-03-01T08:00:00Z')
const message = (id, author, createdAt) => ({ id, author, createdAt, text: id })
const ids = (days) => days.map(({ runs }) => runs.map(({ messages }) => messages.map(({ id }) => id)))

test('consecutive messages split on a sender change or a gap beyond five minutes', () => {
  const days = groupMessages([
    message('a', 'lia', start),
    message('b', 'lia', start + 5 * minute),
    message('c', 'lia', start + 10 * minute + 1),
    message('d', 'me', start + 11 * minute),
    message('e', 'lia', start + 12 * minute),
  ], 'Europe/Kyiv')
  assert.deepEqual(ids(days), [[['a', 'b'], ['c'], ['d'], ['e']]])
})

test('local midnight starts a new section even for the same sender within five minutes', () => {
  const beforeMidnight = Date.parse('2026-03-01T21:59:00Z')
  const history = [
    message('a', 'lia', beforeMidnight),
    message('b', 'lia', beforeMidnight + 2 * minute),
  ]
  assert.deepEqual(ids(groupMessages(history, 'Europe/Kyiv')), [[['a']], [['b']]])
  assert.deepEqual(ids(groupMessages(history, 'UTC')), [[['a', 'b']]])
})

test('legacy messages keep their order and text without invented dates or grouping windows', () => {
  const { room } = migrateMessages({
    room: [{ id: 'a', author: 'lia', text: 'Старий текст' },
      message('b', 'lia', NaN), message('c', 'me', start)],
  })
  assert.equal(room[0].text, 'Старий текст')
  assert.deepEqual(room.map(({ createdAt }) => createdAt), [null, null, start])
  assert.deepEqual(ids(groupMessages(room, 'UTC')), [[['a'], ['b']], [['c']]])
})

test('group accent respects membership and selects a free fallback while no color is saved', () => {
  const members = ['lia', 'bohdan', 'me']
  const memberColors = normalizeMemberColors('first', members, { lia: 'stone', bohdan: 'stone', removed: 'silver' })
  assert.equal(Object.keys(groupColors).length, 20)
  assert.equal(new Set(Object.values(memberColors)).size, 2)
  const group = { members, memberColors }
  const preview = memberAccent(group, 'me')
  assert.ok(preview && !Object.values(memberColors).includes(preview))
  assert.equal(memberAccent(group, 'lia'), 'stone')
  assert.equal(memberAccent(group, 'removed'), undefined)
  assert.equal(memberAccent({ members, memberColors: { me: 'lime' } }, 'me'), 'lime')
  assert.equal(memberAccent({ members, memberColors: { me: 'coral' } }, 'me'), 'coral')
})
