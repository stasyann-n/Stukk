import { isAuthError } from '@supabase/supabase-js'

export function authErrorMessage(error: unknown): string {
  if (isAuthError(error)) {
    if (error.status === 429) return 'Забагато спроб. Зачекайте й повторіть.'

    switch (error.code) {
      case 'invalid_credentials':
        return 'Перевірте email і пароль.'
      case 'email_not_confirmed':
        return 'Спочатку підтвердьте email за посиланням із листа.'
      case 'weak_password':
        return 'Цей пароль не відповідає вимогам безпеки. Оберіть надійніший.'
      case 'same_password':
        return 'Новий пароль має відрізнятися від поточного.'
    }

    if (error.name === 'AuthRetryableFetchError') {
      return 'Supabase тимчасово недоступний. Перевірте з’єднання й повторіть.'
    }
  }

  return 'Не вдалося виконати дію. Перевірте з’єднання й повторіть.'
}
