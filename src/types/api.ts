import type { ProfileFields } from './profile'

export type ApiErrorCode =
  | 'validation' | 'invalid_credentials' | 'email_not_confirmed' | 'weak_password'
  | 'rate_limited' | 'unauthenticated' | 'forbidden' | 'profile_not_found'
  | 'configuration' | 'network' | 'aborted' | 'unexpected' | 'invalid_callback'

export type ApiError = { code: ApiErrorCode; message: string }
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError }

export type CurrentUser = { id: string; email: string | null; emailConfirmed: boolean }
export type Credentials = { email: string; password: string }
export type ProfilePatch = Partial<ProfileFields>
export type SignUpOutcome =
  | { status: 'confirmation_required' }
  | { status: 'signed_in'; user: CurrentUser }

export type AuthChange = {
  event: 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'PASSWORD_RECOVERY' | 'TOKEN_REFRESHED' | 'USER_UPDATED'
  user: CurrentUser | null
}

export type AuthCallbackOutcome =
  | { status: 'no_callback' }
  | { status: 'signed_in' | 'password_recovery'; user: CurrentUser }
