import type { ProfileFields } from '../types/profile'
import { getSupabaseClient } from './supabase'

export async function getOwnProfile(userId: string, signal: AbortSignal) {
  const { data, error } = await getSupabaseClient().from('profiles')
    .select().eq('id', userId).abortSignal(signal).single()
  if (error) throw error
  return data
}

export async function updateOwnProfile(userId: string, fields: ProfileFields) {
  const displayName = fields.display_name?.trim() || null
  const values: ProfileFields = {
    display_name: displayName,
    university_id: fields.university_id,
    study_city_id: fields.study_city_id,
    target_city_id: fields.target_city_id,
    onboarding_completed: fields.onboarding_completed,
  }

  if (values.onboarding_completed && (!displayName || !values.university_id || !values.study_city_id || !values.target_city_id)) {
    throw new Error('Для завершення анкети заповніть ім’я, університет, місто навчання та місто пошуку житла.')
  }

  const { data, error } = await getSupabaseClient().from('profiles')
    .update(values).eq('id', userId).select().single()
  if (error) throw error
  return data
}
