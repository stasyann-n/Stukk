import type { Group } from '../types/demo'
import { findCityByName, normalizeSearch } from './catalogs'

export type GroupOrder = 'default' | 'budget-asc' | 'budget-desc'

export interface GroupFilters {
  query: string
  cityId?: string
  maxBudget: number
  availableOnly: boolean
  order: GroupOrder
}

export const defaultGroupFilters: GroupFilters = {
  query: '',
  maxBudget: 0,
  availableOnly: false,
  order: 'default',
}

export function searchGroups(groups: readonly Group[], filters: GroupFilters) {
  const query = normalizeSearch(filters.query)
  const matches = groups.filter((group) => {
    if (query && ![group.name, group.description].some((text) => normalizeSearch(text).includes(query))) return false
    if (filters.cityId && (group.cityId ?? findCityByName(group.city)?.id) !== filters.cityId) return false
    if (filters.maxBudget && group.budget > filters.maxBudget) return false
    return !filters.availableOnly || group.members.length < group.capacity
  })

  if (filters.order === 'default') return matches
  const direction = filters.order === 'budget-asc' ? 1 : -1
  return matches.sort((a, b) => direction * (a.budget - b.budget))
}
