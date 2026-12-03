import { cityById, universityById } from './catalogs'
import type { ProfilePatch } from '../types/api'
import type { StudentProfile } from '../types/demo'
import type { Profile } from '../types/profile'

export function accountProfilePatch(changes: Partial<StudentProfile>): ProfilePatch {
  const patch: ProfilePatch = {}
  if (changes.name !== undefined) patch.display_name = changes.name
  if ('universityId' in changes) patch.university_id = changes.universityId ?? null
  if ('studyCityId' in changes) patch.study_city_id = changes.studyCityId ?? null
  if ('targetCityId' in changes) patch.target_city_id = changes.targetCityId ?? null
  return patch
}

export function accountStudentProfile(local: StudentProfile, profile: Profile, draft: ProfilePatch): StudentProfile {
  const fields = { ...profile, ...draft }
  const universityId = fields.university_id ?? undefined
  const studyCityId = fields.study_city_id ?? undefined
  const targetCityId = fields.target_city_id ?? undefined
  return {
    ...local,
    name: fields.display_name ?? '',
    universityId,
    university: universityId ? universityById.get(universityId)?.name ?? universityId : '',
    studyCityId,
    city: studyCityId ? cityById.get(studyCityId)?.name ?? studyCityId : '',
    targetCityId,
    targetCity: targetCityId ? cityById.get(targetCityId)?.name ?? targetCityId : '',
  }
}
