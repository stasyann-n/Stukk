import type { ApiResult, CurrentUser, ProfilePatch } from '../types/api'
import type { Profile } from '../types/profile'
import { ApiRequestError, apiResult } from './api-errors'
import { getCurrentUser } from './auth'
import { getSupabaseClient } from './supabase'

export function hasRequiredProfileFields(fields: ProfilePatch) {
  return Boolean(fields.display_name?.trim() && fields.university_id && fields.study_city_id && fields.target_city_id)
}

async function ownUser() {
  const result = await getCurrentUser()
  if (!result.ok) throw new ApiRequestError(result.error.code, result.error.message)
  if (!result.data) throw new ApiRequestError('unauthenticated')
  return result.data
}

export function getProfile({ signal }: { signal?: AbortSignal } = {}): Promise<ApiResult<Profile>> {
  return apiResult(async () => {
    if (signal?.aborted) throw new ApiRequestError('aborted')
    const user = await ownUser()
    if (signal?.aborted) throw new ApiRequestError('aborted')
    const query = getSupabaseClient().from('profiles').select().eq('id', user.id)
    const { data, error, status } = await (signal ? query.abortSignal(signal) : query).single()
    if (signal?.aborted) throw new ApiRequestError('aborted')
    if (status === 0) throw new ApiRequestError('network')
    if (error) throw error
    return data
  })
}

export function updateProfile(patch: ProfilePatch, { expectedUser }: { expectedUser?: CurrentUser } = {}): Promise<ApiResult<Profile>> {
  return apiResult(async () => {
    const user = await ownUser()
    if (expectedUser && user.id !== expectedUser.id) throw new ApiRequestError('unauthenticated')
    const values: ProfilePatch = {}
    if (patch.display_name !== undefined) values.display_name = patch.display_name?.trim() || null
    if (patch.university_id !== undefined) values.university_id = patch.university_id
    if (patch.study_city_id !== undefined) values.study_city_id = patch.study_city_id
    if (patch.target_city_id !== undefined) values.target_city_id = patch.target_city_id
    if (patch.onboarding_completed !== undefined) values.onboarding_completed = patch.onboarding_completed
    if (patch.avatar_config !== undefined) values.avatar_config = patch.avatar_config
    if (patch.avatar_mode !== undefined) values.avatar_mode = patch.avatar_mode
    if (patch.avatar_photo_path !== undefined) values.avatar_photo_path = patch.avatar_photo_path
    if (Object.keys(values).length === 0) throw new ApiRequestError('validation', 'Виберіть, які дані профілю оновити.')

    const { data, error, status } = await getSupabaseClient().from('profiles')
      .update(values).eq('id', user.id).select().single()
    if (status === 0) throw new ApiRequestError('network')
    if (error) throw error
    return data
  })
}
