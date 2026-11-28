import { migrateMessages } from './messages'
import { migrateAvatar } from './avatar'
import { normalizeMemberColors } from './groupColors'
import { migrateRules } from './groupRules'
import { cityById, findCityByName, findLegacyUniversity, officialDistricts, universityById } from './catalogs'
import type { DemoState, StudentProfile } from '../types/demo'
import { freshDemo, personalKey, studentById } from './demo'

const key = 'stuk:demo:v2'
const legacyKey = 'stuk:demo:v1'

function migrateProfile(saved: StudentProfile & { joinGroup?: boolean }): StudentProfile {
  const { joinGroup: _oldPreference, ...profile } = saved
  const university = profile.universityId ? universityById.get(profile.universityId)
    : findLegacyUniversity(profile.university, profile.city)
  const city = cityById.get(profile.targetCityId ?? '') ?? findCityByName(profile.targetCity)
  return {
    ...profile,
    avatar: migrateAvatar(profile.avatar),
    universityId: university?.id ?? profile.universityId,
    university: university?.name ?? profile.university,
    city: university?.city ?? profile.city,
    targetCityId: city?.id ?? profile.targetCityId,
    targetCity: city?.name ?? profile.targetCity,
    districts: officialDistricts(city, profile.districts),
  }
}

export function readDemo(): DemoState {
  const defaults = freshDemo()
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<DemoState> | null
    if (parsed?.profile && Array.isArray(parsed.groups)) {
      return {
        ...defaults,
        ...parsed,
        step: Math.max(0, Math.min(5, Math.trunc(Number(parsed.step) || 0))),
        profile: migrateProfile({ ...defaults.profile, ...parsed.profile }),
        messages: migrateMessages(parsed.messages),
        groups: parsed.groups.map((group) => {
          const city = cityById.get(group.cityId ?? '') ?? findCityByName(group.city)
          return {
            ...group, cityId: city?.id ?? group.cityId, districts: officialDistricts(city, group.districts),
            rules: migrateRules(group.rules), memberColors: normalizeMemberColors(group.id, group.members, group.memberColors),
          }
        }),
      }
    }

    const legacy = JSON.parse(localStorage.getItem(legacyKey) ?? 'null') as {
      savedIds?: string[]; knockedIds?: string[]; matches?: string[]; messages?: Record<string, string[]>
    } | null
    const known = (ids: string[] = []) => Array.isArray(ids) ? ids.filter((id) => studentById(id)) : []
    const matches = known(legacy?.matches)
    const messages = Object.fromEntries(matches.map((id) => [personalKey(id), (legacy?.messages?.[id] ?? [])
      .map((text, index) => ({ id: `legacy-${index}`, author: 'me', text, createdAt: null }))]))
    return { ...defaults, saved: known(legacy?.savedIds), outgoing: known(legacy?.knockedIds), matches, messages }
  } catch {
    return defaults
  }
}

export function saveDemo(state: DemoState) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    // Keep the current session interactive when browser storage is unavailable.
  }
}
