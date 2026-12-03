import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import ProfileTest from './components/ProfileTest'
import { getCurrentUser, handleAuthCallback, resetPassword, signIn, signOut, signUp, subscribeToAuthChanges, updatePassword } from './data/auth'
import type { ApiResult, CurrentUser } from './types/api'
import './styles/auth-test.css'

type Mode = 'sign-in' | 'sign-up' | 'reset' | 'update'

const labels: Record<Mode, string> = {
  'sign-in': 'Увійти',
  'sign-up': 'Зареєструватися',
  reset: 'Надіслати посилання',
  update: 'Зберегти новий пароль',
}

function AuthTest() {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [mode, setMode] = useState<Mode>('sign-in')
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let authChanged = false
    const subscription = subscribeToAuthChanges(({ event, user }) => {
      if (event === 'INITIAL_SESSION') return
      authChanged = true
      setUser(user)
      if (event === 'PASSWORD_RECOVERY') {
        setMode('update')
        setNotice('Введіть новий пароль.')
      }
      if (event === 'SIGNED_OUT') setMode('sign-in')
    })

    async function initialize() {
      if (!subscription.ok) {
        setError(subscription.error.message)
        setLoading(false)
        return
      }
      const callback = await handleAuthCallback()
      if (!active) return
      if (!callback.ok) setError(callback.error.message)
      if (callback.ok && callback.data.status !== 'no_callback') {
        setUser(callback.data.user)
        if (callback.data.status === 'password_recovery') {
          setMode('update')
          setNotice('Введіть новий пароль.')
        }
      } else {
        const current = await getCurrentUser()
        if (!active) return
        if (!authChanged && current.ok) setUser(current.data)
        if (!current.ok && callback.ok) setError(current.error.message)
      }
      setLoading(false)
    }

    void initialize()
    return () => {
      active = false
      if (subscription.ok) subscription.data()
    }
  }, [])

  function changeMode(next: Mode) {
    setMode(next)
    setNotice('')
    setError('')
  }

  async function run<T>(action: () => Promise<ApiResult<T>>, onSuccess: (data: T) => void) {
    setPending(true)
    setError('')
    setNotice('')
    try {
      const result = await action()
      if (result.ok) onSuccess(result.data)
      else setError(result.error.message)
    } finally {
      setPending(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const email = String(fields.get('email') ?? '')
    const password = String(fields.get('password') ?? '')

    switch (mode) {
      case 'sign-up':
        void run(() => signUp({ email, password }), (data) => {
          if (data.status === 'confirmation_required') {
            setNotice('Якщо реєстрацію прийнято, перевірте пошту й відкрийте посилання в цьому браузері.')
          } else setUser(data.user)
          form.reset()
        })
        break
      case 'sign-in':
        void run(() => signIn({ email, password }), (user) => { setUser(user); form.reset() })
        break
      case 'reset':
        void run(() => resetPassword({ email }), () => {
          setNotice('Якщо акаунт існує, надійде лист. Відкрийте посилання в цьому браузері.')
          form.reset()
        })
        break
      case 'update':
        void run(() => updatePassword({ password }), () => {
          setMode('sign-in')
          setNotice('Пароль оновлено.')
          form.reset()
        })
        break
    }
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
                <button disabled={pending} onClick={() => { void run(signOut, () => { setUser(null); setMode('sign-in') }) }}>Вийти</button>
              </div>
            </>
          )}
          {user && !editingPassword && <ProfileTest key={user.id} />}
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

createRoot(document.getElementById('root')!).render(
  <main>
    <a href="./">До демо Stukk</a>
    <h1>Перевірка авторизації Stukk</h1>
    <AuthTest />
  </main>,
)
