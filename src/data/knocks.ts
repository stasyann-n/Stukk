import { ApiRequestError, apiResult } from './api-errors'
import { requireUuid } from './chat-api'
import { getSupabaseClient } from './supabase'
import type { StudentProfile } from '../types/demo'
import type { Discovery } from '../types/knocks'

export type DiscoveryPatch = Partial<Pick<StudentProfile, 'hidden' | 'status' | 'avatar'>>

function checkResponse({ status, error }: { status: number; error: { code: string } | null }) {
  if (!status) throw new ApiRequestError('network')
  if (error?.code === 'PGRST202' || error?.code === 'PGRST205') {
    throw new ApiRequestError('configuration', 'Пошук студентів ще не підключено на сервері.')
  }
  if (error) throw error
}

export function getDiscovery(userId: string) {
  return apiResult(async () => {
    const result = await getSupabaseClient().from('student_discovery').select().eq('user_id', userId).maybeSingle()
    checkResponse(result)
    return result.data
  })
}

export function updateDiscovery(userId: string, patch: DiscoveryPatch) {
  return apiResult(async () => {
    const result = await getSupabaseClient().rpc('stukk_update_discovery', {
      expected_user_id: userId, is_hidden: patch.hidden, search_status: patch.status, avatar_config: patch.avatar,
    }).single<Discovery>()
    checkResponse(result)
    if (result.data?.user_id !== userId) throw new ApiRequestError('forbidden')
    return result.data
  })
}

export function listStudents() {
  return apiResult(async () => {
    const result = await getSupabaseClient().rpc('stukk_list_students')
    checkResponse(result)
    return result.data ?? []
  })
}

export function sendKnock(userId: string, otherUserId: string, dismiss = false) {
  return apiResult(async () => {
    requireUuid(userId)
    requireUuid(otherUserId)
    const result = await getSupabaseClient().rpc('stukk_knock', {
      expected_user_id: userId, other_user_id: otherUserId, dismiss,
    })
    checkResponse(result)
    if (result.data !== null) requireUuid(result.data)
    return result.data
  })
}

export function listChatPeers() {
  return apiResult(async () => {
    const result = await getSupabaseClient().rpc('stukk_chat_peers')
    checkResponse(result)
    return result.data ?? []
  })
}
