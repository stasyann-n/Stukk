import { useId, useState, type ReactNode } from 'react'
import { Progress } from './Controls'
import Icon, { type IconName } from './Icon'
import { BackLink, Wordmark } from './Navigation'
import type { Profile } from '../types/profile'

export const MIN_PASSWORD_LENGTH = 6

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return 'Введи email, щоб продовжити.'
  if (!EMAIL_PATTERN.test(trimmed)) return 'Перевір формат пошти, наприклад student@univ.ua.'
  return ''
}

export function validatePassword(value: string): string {
  if (!value) return 'Введи пароль.'
  if (value.length < MIN_PASSWORD_LENGTH) return `Пароль має містити щонайменше ${MIN_PASSWORD_LENGTH} символів.`
  return ''
}

export function validatePasswordConfirm(password: string, confirm: string): string {
  if (!confirm) return 'Повтори пароль для перевірки.'
  if (password !== confirm) return 'Паролі не збігаються.'
  return ''
}

export function AuthShell({ backHref, title, subtitle, badge, children, footer }: {
  backHref?: string
  title: string
  subtitle?: string
  badge?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <main className="screen auth-screen">
      <div className="auth-shell">
        <header className="auth-header">
          {backHref ? <BackLink href={backHref} circle /> : <span className="auth-header__spacer" aria-hidden="true" />}
          <Wordmark />
          {badge ? <span className="tag auth-header__badge">{badge}</span> : <span className="auth-header__spacer" aria-hidden="true" />}
        </header>
        <section className="auth-intro">
          <h1>{title}</h1>
          {subtitle && <p className="muted auth-intro__subtitle">{subtitle}</p>}
        </section>
        {children}
        {footer && <footer className="auth-footer">{footer}</footer>}
      </div>
    </main>
  )
}

export function AuthModeSwitch({ active }: { active: 'sign-in' | 'sign-up' }) {
  return (
    <nav className="auth-tabs" aria-label="Вибір дії">
      <a href="#auth/sign-in" className={`chip${active === 'sign-in' ? ' chip--active' : ''}`} aria-current={active === 'sign-in' ? 'page' : undefined}>
        Увійти
      </a>
      <a href="#auth/sign-up" className={`chip${active === 'sign-up' ? ' chip--active' : ''}`} aria-current={active === 'sign-up' ? 'page' : undefined}>
        Створити акаунт
      </a>
    </nav>
  )
}

export type FieldVisualState = 'default' | 'focus' | 'filled' | 'hover' | 'error' | 'disabled' | 'success'

export function EmailInput({
  label = 'Email',
  name = 'email',
  value,
  onChange,
  onBlur,
  placeholder = 'student@univ.ua',
  hint,
  error,
  disabled,
  autoComplete = 'email',
  visualState,
}: {
  label?: string
  name?: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  hint?: string
  error?: string
  disabled?: boolean
  autoComplete?: string
  visualState?: FieldVisualState
}) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined
  const stateClass = visualState && visualState !== 'default'
    ? ` input-control--${visualState}`
    : error ? ' input-control--error' : value.trim() ? ' input-control--filled' : ''

  return (
    <div className={`field auth-field${error ? ' auth-field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type="email"
        inputMode="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        required
        className={`input-control${stateClass}`}
        aria-invalid={Boolean(error) || visualState === 'error' || undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
      />
      {error && <p id={errorId} className="field-error" role="alert">{error}</p>}
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
    </div>
  )
}

export function PasswordInput({
  label = 'Пароль',
  name = 'password',
  value,
  onChange,
  onBlur,
  placeholder = '••••••••',
  hint,
  error,
  disabled,
  autoComplete = 'current-password',
  showRequirements = false,
  matchesTarget,
  visualState,
}: {
  label?: string
  name?: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  hint?: string
  error?: string
  disabled?: boolean
  autoComplete?: string
  showRequirements?: boolean
  matchesTarget?: string
  visualState?: FieldVisualState
}) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const hintId = hint ? `${id}-hint` : undefined
  const rulesId = showRequirements ? `${id}-rules` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, rulesId, hintId].filter(Boolean).join(' ') || undefined
  const meetsLength = value.length >= MIN_PASSWORD_LENGTH
  const matches = matchesTarget !== undefined && value.length > 0 && value === matchesTarget
  const toggleTarget = name === 'confirmPassword' ? 'підтвердження пароля' : 'пароль'
  const stateClass = visualState && visualState !== 'default'
    ? ` input-control--${visualState}`
    : error ? ' input-control--error' : matches ? ' input-control--success' : value ? ' input-control--filled' : ''

  return (
    <div className={`field auth-field${error ? ' auth-field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          required
          className={`input-control input-control--password${stateClass}`}
          aria-invalid={Boolean(error) || visualState === 'error' || undefined}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
        />
        <button
          type="button"
          className="password-toggle"
          disabled={disabled}
          aria-label={visible ? `Приховати ${toggleTarget}` : `Показати ${toggleTarget}`}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} />
        </button>
      </div>
      {error && <p id={errorId} className="field-error" role="alert">{error}</p>}
      {showRequirements && (
        <ul id={rulesId} className="password-rules" aria-label="Вимоги до пароля">
          <li className={meetsLength ? 'is-met' : undefined}>
            <Icon name="check" />
            <span>Щонайменше {MIN_PASSWORD_LENGTH} символів</span>
          </li>
        </ul>
      )}
      {!error && matches && (
        <p className="field-success">
          <Icon name="check" />
          <span>Паролі збігаються</span>
        </p>
      )}
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
    </div>
  )
}

export type BannerTone = 'error' | 'success' | 'info' | 'loading'

export function AuthBanner({
  tone,
  icon,
  title,
  message,
  action,
  role,
}: {
  tone: BannerTone
  icon?: IconName
  title?: string
  message: string
  action?: ReactNode
  role?: 'alert' | 'status'
}) {
  const resolvedRole = role ?? (tone === 'error' ? 'alert' : 'status')
  const resolvedIcon: IconName = icon ?? (tone === 'error' ? 'alert' : tone === 'success' ? 'check' : tone === 'loading' ? 'refresh' : 'mail')
  return (
    <div className={`auth-banner auth-banner--${tone}`}>
      <span className="auth-banner__icon" aria-hidden="true">
        {tone === 'loading' ? <span className="spinner" /> : <Icon name={resolvedIcon} />}
      </span>
      <div className="auth-banner__body">
        {title && <strong>{title}</strong>}
        <p role={resolvedRole}>{message}</p>
        {action && <div className="auth-banner__action">{action}</div>}
      </div>
    </div>
  )
}

export function AuthStatusCard({
  tone,
  icon,
  title,
  email,
  description,
  tips,
  statusText,
  statusRole,
  children,
}: {
  tone: BannerTone
  icon: IconName
  title: string
  email?: string
  description: string
  tips?: readonly string[]
  statusText?: string
  statusRole?: 'alert' | 'status'
  children?: ReactNode
}) {
  return (
    <section className={`panel auth-status-card auth-status-card--${tone}`}>
      <div className="auth-status-card__badge" aria-hidden="true">
        {tone === 'loading' ? <span className="spinner spinner--lg" /> : <Icon name={icon} />}
      </div>
      <h2>{title}</h2>
      {email && <p className="auth-email-pill">{email}</p>}
      <p className="muted" role={statusRole}>{statusText ?? description}</p>
      {statusText && description !== statusText && <p className="muted">{description}</p>}
      {tips && tips.length > 0 && (
        <ul className="auth-tips">
          {tips.map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
      )}
      {children && <div className="auth-status-card__actions">{children}</div>}
    </section>
  )
}

export function SubmitButton({
  busy,
  busyLabel,
  label,
  variant = 'primary',
}: {
  busy?: boolean
  busyLabel: string
  label: string
  variant?: 'primary' | 'secondary'
}) {
  return (
    <button type="submit" className={`button button--${variant} auth-submit`} disabled={busy}>
      {busy && <span className="spinner" aria-hidden="true" />}
      <span>{busy ? busyLabel : label}</span>
    </button>
  )
}

const SURVEY_STEP_TITLES = [
  'Хто за дверима?',
  'Твій ритм',
  'Правила твоїх дверей',
  'Життя за одними дверима',
  'Кого шукаєш?',
  'Твоя особливість',
] as const

export function ResumeOnboardingCard({
  step,
  serverProfile,
  compact = false,
  actionHref = '#rules',
  actionLabel = 'Продовжити анкету',
  secondaryAction,
}: {
  step: number
  serverProfile?: Pick<Profile, 'display_name' | 'university_id' | 'study_city_id' | 'target_city_id' | 'onboarding_completed'>
  compact?: boolean
  actionHref?: string
  actionLabel?: string
  secondaryAction?: ReactNode
}) {
  const safeStep = Math.max(0, Math.min(SURVEY_STEP_TITLES.length - 1, step))
  const requirements = serverProfile ? [
    { label: 'Ім’я', done: Boolean(serverProfile.display_name?.trim()) },
    { label: 'Університет', done: Boolean(serverProfile.university_id) },
    { label: 'Місто навчання', done: Boolean(serverProfile.study_city_id) },
    { label: 'Місто пошуку житла', done: Boolean(serverProfile.target_city_id) },
  ] : []
  const doneCount = requirements.filter((item) => item.done).length

  return (
    <section className={`panel resume-card${compact ? ' resume-card--compact' : ''}`} aria-label="Продовження анкети">
      <div className="panel-heading">
        <span className="tag resume-card__tag">Незавершена анкета</span>
        <span className="muted resume-card__step-label">Крок {safeStep + 1} з {SURVEY_STEP_TITLES.length}</span>
      </div>
      <div className="stack resume-card__body">
        <h2>{SURVEY_STEP_TITLES[safeStep]}</h2>
        <Progress step={safeStep + 1} total={SURVEY_STEP_TITLES.length} />
        <p className="muted">
          Твій прогрес збережено. Повернися до анкети, щоб завершити налаштування профілю й відкрити пошук співмешканців.
        </p>
        {requirements.length > 0 && (
          <div className="resume-card__checklist">
            <p className="resume-card__checklist-title">Обов’язкові поля для профілю ({doneCount}/4):</p>
            <ul className="resume-card__items">
              {requirements.map((item) => (
                <li key={item.label} className={item.done ? 'is-done' : undefined}>
                  <Icon name={item.done ? 'check' : 'alert'} />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="resume-card__actions">
        <a className="button button--primary" href={actionHref}>{actionLabel}</a>
        {secondaryAction}
      </div>
    </section>
  )
}
