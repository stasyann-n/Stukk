import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/profile'
import { ApiRequestError } from './api-errors'

let client: SupabaseClient<Database> | undefined

export function getSupabaseClient(): SupabaseClient<Database> {
  if (client) return client

  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!url || !key) {
    throw new ApiRequestError('configuration', 'Заповніть VITE_SUPABASE_URL і VITE_SUPABASE_PUBLISHABLE_KEY у .env.local.')
  }

  if (!key.startsWith('sb_publishable_')) {
    throw new ApiRequestError('configuration', 'VITE_SUPABASE_PUBLISHABLE_KEY має містити Publishable API Key із Supabase.')
  }

  try {
    client = createClient<Database>(url, key, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: false,
      },
    })
  } catch {
    throw new ApiRequestError('configuration', 'Перевірте VITE_SUPABASE_URL у .env.local.')
  }
  return client
}
