import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const [
  { module: { defaultGroupFilters, searchGroups } },
  { module: { sampleDemo } },
] = await Promise.all([runnerImport('/src/data/groupSearch.ts'), runnerImport('/src/data/demo.ts')])

const { groups } = sampleDemo()
const [lviv, kyiv, kharkiv, kitchen] = groups
const search = (filters, catalog = groups) => searchGroups(catalog, { ...defaultGroupFilters, ...filters })
const ids = (catalog) => catalog.map(({ id }) => id)

test('search matches names and descriptions without case or whitespace sensitivity', () => {
  assert.deepEqual(ids(search({ query: '  СУСІДИ   З ПОДОЛУ  ' })), [kyiv.id])
  assert.deepEqual(ids(search({ query: 'настільні ігри' })), [lviv.id])
  assert.deepEqual(search({ query: 'Харків' }), [])
})

test('city matching uses catalog IDs and supports unambiguous legacy names', () => {
  const legacy = { ...kitchen, cityId: undefined }
  const sameNameElsewhere = { ...kyiv, cityId: kharkiv.cityId }
  assert.deepEqual(search({ cityId: kyiv.cityId }, [kyiv, legacy, sameNameElsewhere]), [kyiv, legacy])
})

test('budget includes the exact cap and vacancies depend on member count', () => {
  assert.deepEqual(ids(search({ maxBudget: lviv.budget })), [lviv.id, kharkiv.id])
  assert.deepEqual(search({ availableOnly: true }, [{ ...kyiv, capacity: kyiv.members.length }, kitchen]), [kitchen])
})

test('combines filters and sorts results without changing the stored group list', () => {
  const snapshot = structuredClone(groups)
  const cityId = kyiv.cityId
  assert.deepEqual(ids(search({ cityId, maxBudget: 6500, availableOnly: true, order: 'budget-asc' })), [kitchen.id, kyiv.id])
  assert.deepEqual(ids(search({ cityId, maxBudget: 6500, availableOnly: true, order: 'budget-desc' })), [kyiv.id, kitchen.id])
  assert.deepEqual(search({ query: 'настільні ігри', cityId, maxBudget: 6000 }), [])
  assert.deepEqual(search(defaultGroupFilters), snapshot)
  assert.deepEqual(groups, snapshot)
})
