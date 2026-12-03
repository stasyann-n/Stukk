import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import ProfileTest from './components/ProfileTest'
import { authErrorMessage } from './data/auth'
import { getSupabaseClient } from './data/supabase'
import './styles/auth-test.css'

type Mode = 'sign-in' | 'sign-up' | 'reset' | 'update'

const labels: Record<Mode, string> = {
  'sign-in': 'Увійти',
  'sign-up': 'Зареєструватися',
  reset: 'Надіслати посилання',
  update: 'Зберегти новий пароль',
}

function AuthTest({ auth }: { auth: SupabaseClient['auth'] }) {
  const [user, setUser] = useState<User | null>(null)
  const [mode, setMode] = useState<Mode>('sign-in')
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const { data: { subscription } } = auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') {
        setMode('update')
        setNotice('Введіть новий пароль.')
      }
      if (event === 'SIGNED_OUT') setMode('sign-in')
    })

    async function initialize() {
      const url = new URL(window.location.href)
      const fragment = new URLSearchParams(url.hash.slice(1))
      const code = url.searchParams.get('code')
      const callbackFailed = ['error', 'error_code', 'error_description'].some(
        (name) => url.searchParams.has(name) || fragment.has(name),
      )

      try {
        if (callbackFailed || code) {
          window.history.replaceState(window.history.state, '', url.pathname)
        }
        if (callbackFailed) {
          setError('Посилання недійсне або прострочене. Запросіть новий лист.')
        } else if (code) {
          const { error } = await auth.exchangeCodeForSession(code)
          if (error && active) {
            setError('Не вдалося відкрити посилання. Відкрийте його в браузері, де зробили запит, або запросіть новий лист.')
          }
        }

        const { data, error } = await auth.getSession()
        if (error) throw error
        if (active) setUser(data.session?.user ?? null)
      } catch (error) {
        if (active) setError(authErrorMessage(error))
      } finally {
        if (active) setLoading(false)
      }
    }

    void initialize()
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [auth])

  function changeMode(next: Mode) {
    setMode(next)
    setNotice('')
    setError('')
  }

  async function run(action: () => Promise<void>) {
    setPending(true)
    setError('')
    setNotice('')
    try {
      await action()
    } catch (error) {
      setError(authErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const email = String(fields.get('email') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    const redirectTo = new URL(window.location.pathname, window.location.origin).href

    void run(async () => {
      switch (mode) {
        case 'sign-up': {
          const { data, error } = await auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })
          if (error) throw error
          if (!data.session) setNotice('Якщо реєстрацію прийнято, перевірте пошту й відкрийте посилання в цьому браузері.')
          break
        }
        case 'sign-in': {
          const { error } = await auth.signInWithPassword({ email, password })
          if (error) throw error
          break
        }
        case 'reset': {
          const { error } = await auth.resetPasswordForEmail(email, { redirectTo })
          if (error) throw error
          setNotice('Якщо акаунт існує, надійде лист. Відкрийте посилання в цьому браузері.')
          break
        }
        case 'update': {
          const { error } = await auth.updateUser({ password })
          if (error) throw error
          setMode('sign-in')
          setNotice('Пароль оновлено.')
          break
        }
      }
      form.reset()
    })
  }

  function signOut() {
    void run(async () => {
      const { error } = await auth.signOut({ scope: 'local' })
      if (error) throw error
    })
  }

  const editingPassword = Boolean(user) && mode === 'update'

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {loading ? <p role="status">Перевіряємо сесію…</p> : (
        <>
          {user && (
            <>
              <p>Ви увійшли як <strong>{user.email}</strong>.</p>
              <p>ID користувача: <code>{user.id}</code></p>
              <div className="auth-actions">
                {!editingPassword && <button disabled={pending} onClick={() => changeMode('update')}>Змінити пароль</button>}
                <button disabled={pending} onClick={signOut}>Вийти</button>
              </div>
            </>
          )}
          {user && !editingPassword && <ProfileTest key={user.id} userId={user.id} />}
          {(!user || editingPassword) && (
            <form key={mode} onSubmit={submit} aria-busy={pending}>
              <fieldset disabled={pending}>
                <legend>{editingPassword ? 'Новий пароль' : labels[mode]}</legend>
                {!editingPassword && (
                  <label>Email <input name="email" type="email" autoComplete="email" required /></label>
                )}
                {mode !== 'reset' && (
                  <label>
                    Пароль
                    <input name="password" type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} required />
                  </label>
                )}
                <div className="auth-actions">
                  <button type="submit">{pending ? 'Зачекайте…' : labels[mode]}</button>
                  {mode !== 'sign-in' && <button type="button" onClick={() => changeMode('sign-in')}>{user ? 'Скасувати' : 'До входу'}</button>}
                  {!user && mode === 'sign-in' && (
                    <>
                      <button type="button" onClick={() => changeMode('sign-up')}>Створити акаунт</button>
                      <button type="button" onClick={() => changeMode('reset')}>Забули пароль?</button>
                    </>
                  )}
                </div>
              </fieldset>
            </form>
          )}
        </>
      )}
    </>
  )
}

function authContent() {
  try {
    return <AuthTest auth={getSupabaseClient().auth} />
  } catch (error) {
    return <p role="alert">{error instanceof Error ? error.message : 'Перевірте налаштування Supabase.'}</p>
  }
}

createRoot(document.getElementById('root')!).render(
  <main>
    <a href="./">До демо Stukk</a>
    <h1>Перевірка авторизації Stukk</h1>
    {authContent()}
  </main>,
)
