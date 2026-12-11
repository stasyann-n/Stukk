import type { ApiError, ApiErrorCode, ApiResult } from '../types/api'

const messages: Record<ApiErrorCode, string> = {
  validation: 'Перевірте введені дані.',
  invalid_credentials: 'Перевірте email і пароль.',
  email_not_confirmed: 'Спочатку підтвердьте email за посиланням із листа.',
  weak_password: 'Цей пароль не відповідає вимогам безпеки. Оберіть надійніший.',
  rate_limited: 'Забагато спроб. Зачекайте й повторіть.',
  unauthenticated: 'Сесія авторизації завершилася або неактивна. Увійди в акаунт і повтори спробу.',
  forbidden: 'У вас немає доступу до цієї дії.',
  profile_not_found: 'Профіль не знайдено. Перевірте, чи створено його для вашого акаунта.',
  configuration: 'Перевірте налаштування Supabase, адреси повернення й міграцію профілів.',
  network: 'Немає з’єднання або Supabase тимчасово недоступний. Перевірте інтернет і повторіть.',
  aborted: 'Запит скасовано.',
  unexpected: 'Не вдалося виконати дію. Повторіть спробу.',
  invalid_callback: 'Посилання недійсне, прострочене або вже використане. Відкрийте його в браузері, де зробили запит, або запросіть новий лист.',
}

export class ApiRequestError extends Error {
  constructor(readonly code: ApiErrorCode, message = messages[code]) {
    super(message)
  }
}

export function failure(error: unknown): { ok: false; error: ApiError } {
  if (error instanceof ApiRequestError) return { ok: false, error: { code: error.code, message: error.message } }

  const details = error && typeof error === 'object'
    ? error as { name?: string; status?: number; code?: string }
    : {}
  let code: ApiErrorCode = 'unexpected'
  if (details.name === 'AbortError') code = 'aborted'
  else if (details.name === 'AuthRetryableFetchError' || details.name === 'TypeError' || details.status === 0) code = 'network'
  else if (details.name === 'AuthSessionMissingError' || details.status === 401) code = 'unauthenticated'
  else if (details.status === 429) code = 'rate_limited'
  else if (details.status === 403) code = 'forbidden'
  else {
    switch (details.code) {
      case 'invalid_credentials': code = 'invalid_credentials'; break
      case 'email_not_confirmed': code = 'email_not_confirmed'; break
      case 'weak_password': code = 'weak_password'; break
      case 'same_password':
        return failure(new ApiRequestError('validation', 'Новий пароль має відрізнятися від поточного.'))
      case '23514':
        return failure(new ApiRequestError('validation', 'Перевірте поля профілю. Для завершення анкети заповніть ім’я, університет, місто навчання та місто пошуку житла.'))
      case '42501': code = 'forbidden'; break
      case 'PGRST116': code = 'profile_not_found'; break
      case 'PGRST204':
      case 'PGRST205':
      case '42703':
      case '42P01': code = 'configuration'; break
    }
  }
  return { ok: false, error: { code, message: messages[code] } }
}

export async function apiResult<T>(action: () => Promise<T>): Promise<ApiResult<T>> {
  try {
    return { ok: true, data: await action() }
  } catch (error) {
    return failure(error)
  }
}
