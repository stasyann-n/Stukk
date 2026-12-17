import { useEffect, useState, type FormEvent } from 'react'
import {
  AuthBanner,
  AuthModeSwitch,
  AuthShell,
  AuthStatusCard,
  EmailInput,
  PasswordInput,
  SubmitButton,
  validateEmail,
  validatePassword,
  validatePasswordConfirm,
} from '../components/AuthControls'
import { getCurrentUser, handleAuthCallback, resetPassword, signIn, signUp, updatePassword } from '../data/auth'
import type { ApiError, CurrentUser } from '../types/api'

export type AuthMode = 'sign-in' | 'sign-up' | 'recover'
type AuthScreen = 'form' | 'verification-pending' | 'recovery-sent'

const screenTitles: Record<AuthMode, { title: string; subtitle: string }> = {
  'sign-in': {
    title: 'Увійти',
    subtitle: 'Повертайся до свого профілю, пошуку співмешканців і чатів.',
  },
  'sign-up': {
    title: 'Створити акаунт',
    subtitle: 'Зареєструйся за поштою, щоб заповнити анкету та шукати сусідів.',
  },
  recover: {
    title: 'Відновлення пароля',
    subtitle: 'Введи email акаунта — якщо він існує, ми надішлемо посилання для нового пароля.',
  },
}

function errorAction(code: ApiError['code'] | undefined, mode: AuthMode) {
  if (code === 'invalid_credentials' && mode === 'sign-in') {
    return <a className="chip" href="#auth/recover">Відновити пароль</a>
  }
  if (code === 'email_not_confirmed') {
    return <a className="chip" href="#auth/sign-up">Зареєструватися з іншою поштою</a>
  }
  return undefined
}

export default function AuthPage({ mode, onSignedIn }: { mode: AuthMode; onSignedIn: (user: CurrentUser) => void }) {
  const [screen, setScreen] = useState<AuthScreen>('form')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [busy, setBusy] = useState(false)
  const [serverError, setServerError] = useState<ApiError | null>(null)
  const [resendBusy, setResendBusy] = useState(false)
  const [resendNotice, setResendNotice] = useState('')
  const [resendError, setResendError] = useState('')

  function resetErrors() {
    setEmailError('')
    setPasswordError('')
    setConfirmError('')
    setServerError(null)
  }

  function validateForm(): boolean {
    const nextEmailError = validateEmail(email)
    const nextPasswordError = mode === 'recover'
      ? ''
      : mode === 'sign-in'
        ? (!password ? 'Введи пароль.' : '')
        : validatePassword(password)
    const nextConfirmError = mode === 'sign-up' ? validatePasswordConfirm(password, confirmPassword) : ''

    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setConfirmError(nextConfirmError)
    return !nextEmailError && !nextPasswordError && !nextConfirmError
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setServerError(null)
    if (!validateForm()) return

    setBusy(true)
    try {
      if (mode === 'sign-in') {
        const result = await signIn({ email, password })
        if (result.ok) {
          setPassword('')
          onSignedIn(result.data)
          return
        }
        setServerError(result.error)
      } else if (mode === 'sign-up') {
        const result = await signUp({ email, password })
        if (!result.ok) {
          setServerError(result.error)
        } else if (result.data.status === 'signed_in') {
          setPassword('')
          setConfirmPassword('')
          onSignedIn(result.data.user)
          return
        } else {
          setPassword('')
          setConfirmPassword('')
          setScreen('verification-pending')
          return
        }
      } else {
        const result = await resetPassword({ email })
        if (result.ok) {
          setResendNotice('')
          setResendError('')
          setScreen('recovery-sent')
          return
        }
        setServerError(result.error)
      }
      setPassword('')
      setConfirmPassword('')
    } finally {
      setBusy(false)
    }
  }

  async function resendRecovery() {
    if (resendBusy) return
    setResendBusy(true)
    setResendNotice('')
    setResendError('')
    try {
      const result = await resetPassword({ email })
      if (result.ok) {
        setResendNotice('Якщо акаунт існує, повторний лист уже надіслано. Відкрий його в цьому браузері.')
      } else {
        setResendError(result.error.message)
      }
    } finally {
      setResendBusy(false)
    }
  }

  if (screen === 'verification-pending') {
    return (
      <AuthShell
        backHref="#home"
        title="Підтвердь свою пошту"
        subtitle="Залишився один крок перед початком анкети."
      >
        <AuthStatusCard
          tone="info"
          icon="mail"
          title="Перевір вхідні листи"
          email={email.trim()}
          statusText="Перевір пошту й відкрий посилання в цьому браузері."
          statusRole="status"
          description="Ми надіслали лист із підтвердженням реєстрації."
          tips={[
            'Відкрий посилання з листа саме в цьому браузері.',
            'Якщо листа немає за 1–2 хвилини, перевір папку «Спам» або «Промоакції».',
          ]}
        >
          <p className="field-hint">
            Повторне надсилання листа підтвердження ще не підключене в API застосунку. Якщо лист не надійшов, перевір «Спам» або введи іншу адресу.
          </p>
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              resetErrors()
              setScreen('form')
            }}
          >
            Змінити email
          </button>
          <a className="button button--plain" href="#auth/sign-in">Перейти до входу</a>
        </AuthStatusCard>
      </AuthShell>
    )
  }

  if (screen === 'recovery-sent') {
    return (
      <AuthShell
        backHref="#auth/sign-in"
        title="Перевір свою пошту"
        subtitle="Якщо ця адреса зареєстрована, лист уже прямує до тебе."
      >
        <AuthStatusCard
          tone="info"
          icon="mail"
          title="Лист для відновлення"
          email={email.trim()}
          statusText="Якщо акаунт існує, надійде лист. Відкрий посилання в цьому браузері."
          statusRole="status"
          description="З міркувань безпеки ми не повідомляємо, чи зареєстрована ця адреса."
          tips={[
            'Перейди за посиланням у цьому ж браузері, з якого надіслано запит.',
            'Заглянь у «Спам» або «Промоакції», якщо листа не видно у вхідних.',
          ]}
        >
          {resendNotice && <AuthBanner tone="success" message={resendNotice} />}
          {resendError && <AuthBanner tone="error" message={resendError} />}
          <button
            type="button"
            className="button button--secondary"
            disabled={resendBusy}
            onClick={() => { void resendRecovery() }}
          >
            {resendBusy && <span className="spinner" aria-hidden="true" />}
            <span>{resendBusy ? 'Надсилаємо…' : 'Надіслати ще раз'}</span>
          </button>
          <button
            type="button"
            className="button button--plain"
            disabled={resendBusy}
            onClick={() => {
              resetErrors()
              setScreen('form')
            }}
          >
            Змінити email
          </button>
          <a className="button button--plain" href="#auth/sign-in">Повернутися до входу</a>
        </AuthStatusCard>
      </AuthShell>
    )
  }

  const copy = screenTitles[mode]
  const backTarget = mode === 'recover' ? '#auth/sign-in' : '#home'

  return (
    <AuthShell backHref={backTarget} title={copy.title} subtitle={copy.subtitle}>
      {mode !== 'recover' && <AuthModeSwitch active={mode} />}

      <form className="panel stack auth-form" onSubmit={submit} aria-busy={busy} noValidate>
        <EmailInput
          value={email}
          disabled={busy}
          error={emailError}
          hint={mode === 'sign-up' ? 'Підійде студентська або особиста пошта, до якої маєш доступ.' : undefined}
          onChange={(next) => {
            setEmail(next)
            if (emailError) setEmailError(validateEmail(next))
            if (serverError) setServerError(null)
          }}
          onBlur={() => {
            if (email.trim()) setEmailError(validateEmail(email))
          }}
        />

        {mode !== 'recover' && (
          <PasswordInput
            label="Пароль"
            value={password}
            disabled={busy}
            error={passwordError}
            autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
            showRequirements={mode === 'sign-up'}
            onChange={(next) => {
              setPassword(next)
              if (passwordError) {
                setPasswordError(mode === 'sign-in' ? (next ? '' : 'Введи пароль.') : validatePassword(next))
              }
              if (mode === 'sign-up' && confirmError && confirmPassword) {
                setConfirmError(validatePasswordConfirm(next, confirmPassword))
              }
              if (serverError) setServerError(null)
            }}
            onBlur={() => {
              if (mode === 'sign-up' && password) setPasswordError(validatePassword(password))
            }}
          />
        )}

        {mode === 'sign-up' && (
          <PasswordInput
            label="Повтори пароль"
            name="confirmPassword"
            value={confirmPassword}
            disabled={busy}
            error={confirmError}
            autoComplete="new-password"
            matchesTarget={password}
            onChange={(next) => {
              setConfirmPassword(next)
              if (confirmError) setConfirmError(validatePasswordConfirm(password, next))
              if (serverError) setServerError(null)
            }}
            onBlur={() => {
              if (confirmPassword) setConfirmError(validatePasswordConfirm(password, confirmPassword))
            }}
          />
        )}

        {mode === 'sign-in' && (
          <div className="auth-form__row">
            <a className="auth-inline-link" href="#auth/recover">Забули пароль?</a>
          </div>
        )}

        {mode === 'sign-up' && (
          <p className="field-hint">
            Після реєстрації ми надішлемо лист для підтвердження пошти.
          </p>
        )}

        {serverError && (
          <AuthBanner
            tone="error"
            message={serverError.message}
            action={errorAction(serverError.code, mode)}
          />
        )}

        <SubmitButton
          busy={busy}
          busyLabel={mode === 'recover' ? 'Надсилаємо…' : mode === 'sign-up' ? 'Створюємо…' : 'Входимо…'}
          label={mode === 'recover' ? 'Надіслати лист' : mode === 'sign-up' ? 'Створити акаунт' : 'Увійти'}
        />
      </form>

      <div className="auth-links">
        {mode === 'sign-in' && (
          <p className="muted">
            Ще немає акаунта? <a className="auth-inline-link" href="#auth/sign-up">Створити акаунт</a>
          </p>
        )}
        {mode === 'sign-up' && (
          <p className="muted">
            Вже є акаунт? <a className="auth-inline-link" href="#auth/sign-in">Увійти</a>
          </p>
        )}
        {mode === 'recover' && (
          <a className="button button--secondary" href="#auth/sign-in">Повернутися до входу</a>
        )}
        <a className="button button--plain" href="#home">На головну</a>
      </div>
    </AuthShell>
  )
}

type LinkState =
  | { status: 'loading' | 'confirmed' | 'saved' }
  | { status: 'recovery'; userId: string }
  | { status: 'error'; message: string }

export function AuthLinkPage({ recovery }: { recovery: boolean }) {
  const [state, setState] = useState<LinkState>({ status: 'loading' })
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void handleAuthCallback().then((result) => {
      if (!active) return
      if (!result.ok) {
        setState({ status: 'error', message: result.error.message })
      } else if (recovery && result.data.status === 'password_recovery') {
        setState({ status: 'recovery', userId: result.data.user.id })
      } else if (!recovery && result.data.status === 'signed_in') {
        setState({ status: 'confirmed' })
      } else {
        setState({
          status: 'error',
          message: 'Відкрий актуальне посилання з листа в браузері, де був зроблений запит.',
        })
      }
    })
    return () => { active = false }
  }, [recovery])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state.status !== 'recovery' || busy) return
    const nextPasswordError = validatePassword(password)
    const nextConfirmError = validatePasswordConfirm(password, confirmPassword)
    setPasswordError(nextPasswordError)
    setConfirmError(nextConfirmError)
    if (nextPasswordError || nextConfirmError) return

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
      if (result.ok) {
        setPassword('')
        setConfirmPassword('')
        setState({ status: 'saved' })
      } else {
        setError(result.error.message)
      }
    } finally {
      setBusy(false)
    }
  }

  if (state.status === 'loading') {
    return (
      <AuthShell
        backHref="/#home"
        title={recovery ? 'Відновлення пароля' : 'Підтвердження пошти'}
        subtitle="Секунду — перевіряємо безпечне посилання з листа."
      >
        <AuthStatusCard
          tone="loading"
          icon="refresh"
          title="Перевіряємо посилання…"
          statusText="Перевіряємо посилання…"
          statusRole="status"
          description="Не закривай цю вкладку."
        />
      </AuthShell>
    )
  }

  if (state.status === 'error') {
    return (
      <AuthShell
        backHref="/#home"
        title={recovery ? 'Відновлення пароля' : 'Підтвердження пошти'}
      >
        <AuthStatusCard
          tone="error"
          icon="alert"
          title="Посилання недійсне або застаріло"
          statusText={state.message}
          statusRole="alert"
          description="Посилання з листа є одноразовим і має обмежений термін дії."
          tips={[
            'Запроси новий лист і відкрий його в цьому самому браузері.',
            'Перевір, чи не відкрив/-ла ти попередній старий лист.',
          ]}
        >
          <a className="button button--primary" href={recovery ? '/#auth/recover' : '/#auth/sign-in'}>
            {recovery ? 'Запросити нове посилання' : 'До входу'}
          </a>
          <a className="button button--plain" href="/#home">На головну</a>
        </AuthStatusCard>
      </AuthShell>
    )
  }

  if (state.status === 'confirmed') {
    return (
      <AuthShell
        backHref="/#home"
        title="Пошту підтверджено!"
        subtitle="Твій акаунт активовано. Пора створити студентський профіль."
      >
        <AuthStatusCard
          tone="success"
          icon="check"
          title="Акаунт готовий"
          statusText="Пошту підтверджено."
          statusRole="status"
          description="Заповни 6-крокову анкету — ми врахуємо твій ритм дня, побут і бюджет для точного підбору."
        >
          <a className="button button--primary" href="/#rules">Перейти до анкети</a>
          <a className="button button--secondary" href="/#me">До профілю</a>
        </AuthStatusCard>
      </AuthShell>
    )
  }

  if (state.status === 'saved') {
    return (
      <AuthShell
        backHref="/#home"
        title="Пароль успішно змінено"
        subtitle="Твій новий пароль уже діє."
      >
        <AuthStatusCard
          tone="success"
          icon="check"
          title="Доступ оновлено"
          statusText="Пароль оновлено."
          statusRole="status"
          description="Ти вже авторизований/-а у своєму акаунті. Можеш переходити до профілю або пошуку."
        >
          <a className="button button--primary" href="/#me">До профілю</a>
          <a className="button button--secondary" href="/#home">На головну</a>
        </AuthStatusCard>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      backHref="/#home"
      title="Новий пароль"
      subtitle="Придумай надійний пароль, який відрізняється від попереднього."
    >
      <form className="panel stack auth-form" onSubmit={submit} aria-busy={busy} noValidate>
        <PasswordInput
          label="Новий пароль"
          value={password}
          disabled={busy}
          error={passwordError}
          autoComplete="new-password"
          showRequirements
          onChange={(next) => {
            setPassword(next)
            if (passwordError) setPasswordError(validatePassword(next))
            if (confirmError && confirmPassword) setConfirmError(validatePasswordConfirm(next, confirmPassword))
            if (error) setError('')
          }}
          onBlur={() => {
            if (password) setPasswordError(validatePassword(password))
          }}
        />
        <PasswordInput
          label="Повтори пароль"
          name="confirmPassword"
          value={confirmPassword}
          disabled={busy}
          error={confirmError}
          autoComplete="new-password"
          matchesTarget={password}
          onChange={(next) => {
            setConfirmPassword(next)
            if (confirmError) setConfirmError(validatePasswordConfirm(password, next))
            if (error) setError('')
          }}
          onBlur={() => {
            if (confirmPassword) setConfirmError(validatePasswordConfirm(password, confirmPassword))
          }}
        />
        {error && <AuthBanner tone="error" message={error} />}
        <SubmitButton busy={busy} busyLabel="Зберігаємо…" label="Зберегти пароль" />
      </form>
    </AuthShell>
  )
}
