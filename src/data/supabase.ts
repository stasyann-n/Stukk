import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | undefined

export function getSupabaseClient(): SupabaseClient {
  if (client) return client

  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!url || !key) {
    throw new Error('Заповніть VITE_SUPABASE_URL і VITE_SUPABASE_PUBLISHABLE_KEY у .env.local.')
  }

  if (!key.startsWith('sb_publishable_')) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY має містити Publishable API Key із Supabase.')
  }

  client = createClient(url, key, {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: false,
    },
  })
  return client
}
