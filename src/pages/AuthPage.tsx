import { useEffect, useState, type FormEvent } from 'react'
import { Wordmark } from '../components/Navigation'
import { getCurrentUser, handleAuthCallback, resetPassword, signIn, signUp, updatePassword } from '../data/auth'
import type { CurrentUser } from '../types/api'

export type AuthMode = 'sign-in' | 'sign-up' | 'recover'

const labels: Record<AuthMode, string> = {
  'sign-in': 'Увійти',
  'sign-up': 'Створити акаунт',
  recover: 'Відновити пароль',
}

export default function AuthPage({ mode, onSignedIn }: { mode: AuthMode; onSignedIn: (user: CurrentUser) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get('email') ?? '')
    const password = String(data.get('password') ?? '')
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'sign-in') {
        const result = await signIn({ email, password })
        if (result.ok) onSignedIn(result.data)
        else setError(result.error.message)
      } else if (mode === 'sign-up') {
        const result = await signUp({ email, password })
        if (!result.ok) setError(result.error.message)
        else if (result.data.status === 'signed_in') onSignedIn(result.data.user)
        else setNotice('Перевір пошту й відкрий посилання в цьому браузері.')
      } else {
        const result = await resetPassword({ email })
        if (result.ok) setNotice('Якщо акаунт існує, надійде лист. Відкрий посилання в цьому браузері.')
        else setError(result.error.message)
      }
      const passwordField = form.elements.namedItem('password')
      if (passwordField instanceof HTMLInputElement) passwordField.value = ''
    } finally {
      setBusy(false)
    }
  }

  return <main className="screen detail-page stack">
    <Wordmark />
    <h1>{labels[mode]}</h1>
    <form className="panel stack" onSubmit={submit} aria-busy={busy}>
      <label className="field">Email<input name="email" type="email" autoComplete="email" required disabled={busy} /></label>
      {mode !== 'recover' && <label className="field">Пароль
        <input name="password" type="password" required disabled={busy}
          autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} />
      </label>}
      {error && <p className="conflict" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <button type="submit" className="button button--primary" disabled={busy}>
        {busy ? 'Зачекай…' : mode === 'recover' ? 'Надіслати посилання' : labels[mode]}
      </button>
    </form>
    {mode !== 'sign-in' && <a className="button button--secondary" href="#auth/sign-in">До входу</a>}
    {mode === 'sign-in' && <div className="stack">
      <a className="button button--secondary" href="#auth/sign-up">Створити акаунт</a>
      <a className="button button--plain" href="#auth/recover">Забули пароль?</a>
    </div>}
    <a className="button button--plain" href="#home">На головну</a>
  </main>
}

type LinkState =
  | { status: 'loading' | 'confirmed' | 'saved' }
  | { status: 'recovery'; userId: string }
  | { status: 'error'; message: string }

export function AuthLinkPage({ recovery }: { recovery: boolean }) {
  const [state, setState] = useState<LinkState>({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void handleAuthCallback().then((result) => {
      if (!active) return
      if (!result.ok) setState({ status: 'error', message: result.error.message })
      else if (recovery && result.data.status === 'password_recovery') {
        setState({ status: 'recovery', userId: result.data.user.id })
      } else if (!recovery && result.data.status === 'signed_in') setState({ status: 'confirmed' })
      else setState({ status: 'error', message: 'Відкрий актуальне посилання з листа в браузері, де був зроблений запит.' })
    })
    return () => { active = false }
  }, [recovery])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state.status !== 'recovery' || busy) return
    const form = event.currentTarget
    const password = String(new FormData(form).get('password') ?? '')
    setError('')
    setBusy(true)
    try {
      const user = await getCurrentUser()
      if (!user.ok) {
        setError(user.error.message)
        return
      }
      if (user.data?.id !== state.userId) {
        setState({ status: 'error', message: 'Сеанс відновлення змінився. Запроси нове посилання.' })
        return
      }
      const result = await updatePassword({ password })
      if (result.ok) setState({ status: 'saved' })
      else setError(result.error.message)
      form.reset()
    } finally {
      setBusy(false)
    }
  }

  return <main className="screen detail-page stack">
    <a className="back-link" href="/#home">← До Stukk</a>
    <h1>{recovery ? 'Відновлення пароля' : 'Підтвердження пошти'}</h1>
    {state.status === 'loading' && <p role="status">Перевіряємо посилання…</p>}
    {state.status === 'error' && <>
      <p className="conflict" role="alert">{state.message}</p>
      <a className="button button--secondary" href={recovery ? '/#auth/recover' : '/#auth/sign-in'}>
        {recovery ? 'Запросити нове посилання' : 'До входу'}
      </a>
    </>}
    {state.status === 'confirmed' && <p role="status">Пошту підтверджено.</p>}
    {state.status === 'saved' && <p role="status">Пароль оновлено.</p>}
    {(state.status === 'confirmed' || state.status === 'saved') &&
      <a className="button button--primary" href="/#me">До профілю</a>}
    {state.status === 'recovery' && <form className="panel stack" onSubmit={submit} aria-busy={busy}>
      <label className="field">Новий пароль
        <input name="password" type="password" autoComplete="new-password" required disabled={busy} />
      </label>
      {error && <p className="conflict" role="alert">{error}</p>}
      <button type="submit" className="button button--primary" disabled={busy}>
        {busy ? 'Зберігаємо…' : 'Зберегти новий пароль'}
      </button>
    </form>}
  </main>
}
