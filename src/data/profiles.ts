import type { ProfileFields } from '../types/profile'
import { getSupabaseClient } from './supabase'

type ProfileEdits = Omit<ProfileFields, 'onboarding_completed'> & { onboarding_completed?: boolean }

export function hasRequiredProfileFields(fields: ProfileEdits) {
  return Boolean(fields.display_name?.trim() && fields.university_id && fields.study_city_id && fields.target_city_id)
}

export async function getOwnProfile(userId: string, signal: AbortSignal) {
  const { data, error } = await getSupabaseClient().from('profiles')
    .select().eq('id', userId).abortSignal(signal).single()
  if (error) throw error
  return data
}

export async function updateOwnProfile(userId: string, fields: ProfileEdits) {
  const values: ProfileEdits = {
    display_name: fields.display_name?.trim() || null,
    university_id: fields.university_id,
    study_city_id: fields.study_city_id,
    target_city_id: fields.target_city_id,
  }

  if (fields.onboarding_completed && !hasRequiredProfileFields(values)) {
    throw new Error('Для завершення анкети заповніть ім’я, університет, місто навчання та місто пошуку житла.')
  }
  if (fields.onboarding_completed !== undefined) values.onboarding_completed = fields.onboarding_completed

  const { data, error } = await getSupabaseClient().from('profiles')
    .update(values).eq('id', userId).select().single()
  if (error) throw error
  return data
}
