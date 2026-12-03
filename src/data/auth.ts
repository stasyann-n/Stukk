import type { User } from '@supabase/supabase-js'
import type { ApiResult, AuthCallbackOutcome, AuthChange, Credentials, CurrentUser, SignUpOutcome } from '../types/api'
import { ApiRequestError, apiResult, failure } from './api-errors'
import { getSupabaseClient } from './supabase'

function toCurrentUser(user: User): CurrentUser {
  return { id: user.id, email: user.email ?? null, emailConfirmed: Boolean(user.email_confirmed_at) }
}

function authRedirect(path: string | undefined, fallback: string): string {
  const route = path?.trim() || (window.location.pathname === '/auth-test.html' ? '/auth-test.html' : fallback)
  const url = new URL(route, window.location.origin)
  if (!route.startsWith('/') || url.origin !== window.location.origin || url.search || url.hash) {
    throw new ApiRequestError('configuration')
  }
  return url.href
}

export function signUp(credentials: Credentials): Promise<ApiResult<SignUpOutcome>> {
  return apiResult(async () => {
    const { data, error } = await getSupabaseClient().auth.signUp({
      email: credentials.email.trim(),
      password: credentials.password,
      options: { emailRedirectTo: authRedirect(import.meta.env.VITE_AUTH_CONFIRMATION_PATH, '/auth/callback') },
    })
    if (error) throw error
    return data.session
      ? { status: 'signed_in', user: toCurrentUser(data.session.user) }
      : { status: 'confirmation_required' }
  })
}

export function signIn(credentials: Credentials): Promise<ApiResult<CurrentUser>> {
  return apiResult(async () => {
    const { data, error } = await getSupabaseClient().auth.signInWithPassword({
      email: credentials.email.trim(), password: credentials.password,
    })
    if (error) throw error
    return toCurrentUser(data.user)
  })
}

export function signOut(): Promise<ApiResult<null>> {
  return apiResult(async () => {
    const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' })
    if (error) throw error
    return null
  })
}

export function resetPassword({ email }: { email: string }): Promise<ApiResult<null>> {
  return apiResult(async () => {
    const redirectTo = authRedirect(import.meta.env.VITE_AUTH_RECOVERY_PATH, '/reset-password')
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), { redirectTo })
    if (error) throw error
    return null
  })
}

export function updatePassword({ password }: { password: string }): Promise<ApiResult<null>> {
  return apiResult(async () => {
    const { error } = await getSupabaseClient().auth.updateUser({ password })
    if (error) throw error
    return null
  })
}

export function getCurrentUser(): Promise<ApiResult<CurrentUser | null>> {
  return apiResult(async () => {
    const { data, error } = await getSupabaseClient().auth.getUser()
    if (error?.name === 'AuthSessionMissingError') return null
    if (error) throw error
    return data.user ? toCurrentUser(data.user) : null
  })
}

export function subscribeToAuthChanges(listener: (change: AuthChange) => void): ApiResult<() => void> {
  try {
    let active = true
    const { data: { subscription } } = getSupabaseClient().auth.onAuthStateChange((event, session) => {
      if (event === 'MFA_CHALLENGE_VERIFIED') return
      const change: AuthChange = { event, user: session ? toCurrentUser(session.user) : null }
      // Let the SDK finish its auth callback before consumers make other SDK calls.
      setTimeout(() => { if (active) listener(change) }, 0)
    })
    return { ok: true, data: () => { active = false; subscription.unsubscribe() } }
  } catch (error) {
    return failure(error)
  }
}

const callbackErrors = ['error', 'error_code', 'error_description']
const implicitParams = ['access_token', 'refresh_token', 'token_type', 'expires_in', 'expires_at', 'provider_token', 'provider_refresh_token', 'type']
const tokenParams = ['access_token', 'refresh_token', 'provider_token', 'provider_refresh_token']
const pendingCallbacks = new Map<string, Promise<ApiResult<AuthCallbackOutcome>>>()

export function handleAuthCallback(): Promise<ApiResult<AuthCallbackOutcome>> {
  if (typeof window === 'undefined') return Promise.resolve(failure(new ApiRequestError('configuration')))

  const url = new URL(window.location.href)
  const href = url.href
  const pending = pendingCallbacks.get(href)
  if (pending) return pending
  const code = url.searchParams.get('code')
  const fragment = new URLSearchParams(url.hash.slice(1))
  const unexpectedTokens = tokenParams.some((key) => url.searchParams.has(key) || fragment.has(key))
  const rejected = unexpectedTokens || callbackErrors.some((key) => url.searchParams.has(key) || fragment.has(key))

  if (!rejected && !url.searchParams.has('code')) {
    return Promise.resolve({ ok: true, data: { status: 'no_callback' } })
  }

  const result = apiResult<AuthCallbackOutcome>(async () => {
    if (rejected || !code) throw new ApiRequestError('invalid_callback')
    const auth = getSupabaseClient().auth
    let recovery = false
    const { data: { subscription } } = auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') recovery = true
    })
    try {
      const { data, error } = await auth.exchangeCodeForSession(code)
      if (error) {
        const { error: mapped } = failure(error)
        if (mapped.code === 'network' || mapped.code === 'rate_limited') throw error
        throw new ApiRequestError('invalid_callback')
      }
      return { status: recovery ? 'password_recovery' : 'signed_in', user: toCurrentUser(data.user) }
    } finally {
      subscription.unsubscribe()
    }
  }).finally(() => {
    pendingCallbacks.delete(href)
    if (window.location.href !== href) return
    url.searchParams.delete('code')
    for (const key of callbackErrors) url.searchParams.delete(key)
    if (unexpectedTokens) for (const key of implicitParams) url.searchParams.delete(key)
    if (rejected) url.hash = ''
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
  }).catch(failure)
  pendingCallbacks.set(href, result)
  return result
}
