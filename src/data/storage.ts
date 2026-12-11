import { migrateMessages } from './messages'
import { migrateAvatar } from './avatar'
import { normalizeMemberColors } from './groupColors'
import { migrateRules } from './groupRules'
import { cityById, findCityByName, findLegacyUniversity, officialDistricts, universityById } from './catalogs'
import type { AvatarMode, DemoState, StudentProfile } from '../types/demo'
import { emptyProfile, freshDemo, personalKey, studentById } from './demo'

const key = 'stuk:demo:v2'
const legacyKey = 'stuk:demo:v1'
const storageKey = (userId?: string) => userId ? `stuk:account:v1:${userId}` : key

function normalizeAvatarMode(value: unknown, hasPhoto: boolean): AvatarMode | undefined {
  if (value === 'photo' && hasPhoto) return 'photo'
  if (value === 'avatar' || value === 'photo') return 'avatar'
  return undefined
}

function normalizePhotoUrl(value: unknown): string | undefined {
  return typeof value === 'string' && value.startsWith('data:image/') ? value : undefined
}

function localAccountProfile(profile: StudentProfile): StudentProfile {
  return {
    ...profile,
    name: emptyProfile.name,
    universityId: undefined,
    university: emptyProfile.university,
    city: emptyProfile.city,
    studyCityId: undefined,
    targetCityId: undefined,
    targetCity: emptyProfile.targetCity,
    avatarMode: undefined,
    avatarPhotoUrl: undefined,
    avatarPhotoPath: undefined,
    verified: false,
  }
}

function migrateProfile(saved: StudentProfile & { joinGroup?: boolean }): StudentProfile {
  const { joinGroup: _oldPreference, ...profile } = saved
  const university = profile.universityId ? universityById.get(profile.universityId)
    : findLegacyUniversity(profile.university, profile.city)
  const city = cityById.get(profile.targetCityId ?? '') ?? findCityByName(profile.targetCity)
  const avatarPhotoUrl = normalizePhotoUrl(profile.avatarPhotoUrl)
  return {
    ...profile,
    avatar: migrateAvatar(profile.avatar),
    avatarPhotoUrl,
    avatarMode: normalizeAvatarMode(profile.avatarMode, Boolean(avatarPhotoUrl)),
    universityId: university?.id ?? profile.universityId,
    university: university?.name ?? profile.university,
    city: university?.city ?? profile.city,
    targetCityId: city?.id ?? profile.targetCityId,
    targetCity: city?.name ?? profile.targetCity,
    districts: officialDistricts(city, profile.districts),
  }
}

export function readDemo(userId?: string): DemoState {
  const defaults = freshDemo()
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null') as Partial<DemoState> | null
    if (parsed?.profile && Array.isArray(parsed.groups)) {
      return {
        ...defaults,
        ...parsed,
        step: Math.max(0, Math.min(5, Math.trunc(Number(parsed.step) || 0))),
        profile: userId
          ? localAccountProfile({ ...defaults.profile, ...parsed.profile, avatar: migrateAvatar(parsed.profile.avatar) })
          : migrateProfile({ ...defaults.profile, ...parsed.profile }),
        completed: userId ? false : parsed.completed ?? defaults.completed,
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

    if (userId) return defaults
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

export function saveDemo(state: DemoState, userId?: string) {
  try {
    const local = userId ? { ...state, completed: false, profile: localAccountProfile(state.profile) } : state
    localStorage.setItem(storageKey(userId), JSON.stringify(local))
  } catch {
    // Keep the current session interactive when browser storage is unavailable.
  }
}
