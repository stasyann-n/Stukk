import { useState } from 'react'
import {
  AuthBanner,
  AuthModeSwitch,
  AuthShell,
  AuthStatusCard,
  EmailInput,
  PasswordInput,
  ResumeOnboardingCard,
  SubmitButton,
} from '../components/AuthControls'
import { EntryDoors } from '../components/Illustrations'
import { Wordmark } from '../components/Navigation'

type PreviewId =
  | 'screen-01'
  | 'screen-02'
  | 'screen-03'
  | 'screen-04'
  | 'screen-05'
  | 'screen-06'
  | 'screen-07'
  | 'screen-08'
  | 'screen-09'
  | 'screen-10'
  | 'states'

const previewOptions: ReadonlyArray<{ id: PreviewId; label: string }> = [
  { id: 'screen-01', label: '01 · Вітальний' },
  { id: 'screen-02', label: '02 · Реєстрація' },
  { id: 'screen-03', label: '03 · Вхід' },
  { id: 'screen-04', label: '04 · Очікування пошти' },
  { id: 'screen-05', label: '05 · Пошту підтверджено' },
  { id: 'screen-06', label: '06 · Відновлення' },
  { id: 'screen-07', label: '07 · Лист відновлення' },
  { id: 'screen-08', label: '08 · Новий пароль' },
  { id: 'screen-09', label: '09 · Пароль змінено' },
  { id: 'screen-10', label: '10 · Продовження анкети' },
  { id: 'states', label: 'Компоненти й стани' },
]

function Screen04InteractivePreview() {
  const [resendPhase, setResendPhase] = useState<'idle' | 'loading' | 'success'>('idle')
  const [notice, setNotice] = useState('')

  function triggerResend() {
    if (resendPhase === 'loading') return
    setResendPhase('loading')
    setNotice('')
    window.setTimeout(() => {
      setResendPhase('success')
    }, 650)
  }

  return (
    <AuthShell
      backHref="#dev-auth-preview/screen-02"
      title="Підтвердь свою пошту"
      subtitle="Залишився один крок перед початком анкети."
    >
      <AuthStatusCard
        tone="info"
        icon="mail"
        title="Перевір вхідні листи"
        email="solomiia.student@univ.ua"
        statusText="Перевір пошту й відкрий посилання в цьому браузері."
        description="Ми надіслали лист із підтвердженням реєстрації."
        tips={[
          'Відкрий посилання з листа саме в цьому браузері.',
          'Якщо листа немає за 1–2 хвилини, перевір папку «Спам» або «Промоакції».',
        ]}
      >
        {resendPhase === 'success' && (
          <AuthBanner tone="success" message="Лист надіслано повторно (демонстрація UI-стану)." />
        )}
        {notice && <AuthBanner tone="info" message={notice} />}
        <button
          type="button"
          className="button button--secondary"
          disabled={resendPhase === 'loading'}
          onClick={triggerResend}
        >
          {resendPhase === 'loading' && <span className="spinner" aria-hidden="true" />}
          <span>{resendPhase === 'loading' ? 'Надсилаємо…' : 'Надіслати лист повторно'}</span>
        </button>
        <button
          type="button"
          className="button button--plain"
          onClick={() => setNotice('У реальному сценарії користувач повертається до форми реєстрації для зміни email.')}
        >
          Змінити email
        </button>
        <a className="button button--plain" href="#dev-auth-preview/screen-03">Перейти до входу</a>
      </AuthStatusCard>
    </AuthShell>
  )
}

function Screen07InteractivePreview() {
  const [resendPhase, setResendPhase] = useState<'idle' | 'loading' | 'success'>('idle')

  function triggerResend() {
    if (resendPhase === 'loading') return
    setResendPhase('loading')
    window.setTimeout(() => setResendPhase('success'), 600)
  }

  return (
    <AuthShell
      backHref="#dev-auth-preview/screen-03"
      title="Перевір свою пошту"
      subtitle="Якщо ця адреса зареєстрована, лист уже прямує до тебе."
    >
      <AuthStatusCard
        tone="info"
        icon="mail"
        title="Лист для відновлення"
        email="solomiia.student@univ.ua"
        statusText="Якщо акаунт існує, надійде лист. Відкрий посилання в цьому браузері."
        description="З міркувань безпеки ми не повідомляємо, чи зареєстрована ця адреса."
        tips={[
          'Перейди за посиланням у цьому ж браузері, з якого надіслано запит.',
          'Заглянь у «Спам» або «Промоакції», якщо листа не видно у вхідних.',
        ]}
      >
        {resendPhase === 'success' && (
          <AuthBanner tone="success" message="Якщо акаунт існує, повторний лист уже надіслано." />
        )}
        <button
          type="button"
          className="button button--secondary"
          disabled={resendPhase === 'loading'}
          onClick={triggerResend}
        >
          {resendPhase === 'loading' && <span className="spinner" aria-hidden="true" />}
          <span>{resendPhase === 'loading' ? 'Надсилаємо…' : 'Надіслати ще раз'}</span>
        </button>
        <a className="button button--plain" href="#dev-auth-preview/screen-06">Змінити email</a>
        <a className="button button--plain" href="#dev-auth-preview/screen-03">Повернутися до входу</a>
      </AuthStatusCard>
    </AuthShell>
  )
}

function ComponentsAndStatesBoard() {
  const [demoPass, setDemoPass] = useState('Stukk2026')
  const [demoConfirm, setDemoConfirm] = useState('Stukk202')
  const [demoEmail, setDemoEmail] = useState('solomiia@univ.ua')

  return (
    <main className="screen detail-page stack showcase-board">
      <div className="auth-shell auth-shell--wide">
        <header className="auth-header">
          <Wordmark />
          <span className="tag">UI Kit · Dev Only</span>
        </header>
        <section className="auth-intro">
          <h1>Компоненти та стани</h1>
          <p className="muted auth-intro__subtitle">
            Ізольована вітрина для перевірки всіх візуальних станів форм, кнопок і помилок Stukk 3.0.
          </p>
        </section>

        <section className="panel stack">
          <h2>Стани полів вводу</h2>
          <div className="showcase-grid">
            <EmailInput label="Default" value="" onChange={() => {}} placeholder="student@univ.ua" />
            <EmailInput label="Focus" value="stud" onChange={() => {}} visualState="focus" />
            <EmailInput label="Filled" value={demoEmail} onChange={setDemoEmail} visualState="filled" />
            <EmailInput label="Hover" value="student@univ.ua" onChange={() => {}} visualState="hover" />
            <EmailInput label="Error" value="student@" onChange={() => {}} error="Перевір формат пошти, наприклад student@univ.ua." visualState="error" />
            <EmailInput label="Disabled" value="student@univ.ua" onChange={() => {}} disabled />
            <PasswordInput
              label="Success (пароль і збіг)"
              value={demoPass}
              onChange={setDemoPass}
              matchesTarget={demoPass}
              visualState="success"
            />
            <PasswordInput
              label="Незбіг паролів"
              value={demoConfirm}
              onChange={setDemoConfirm}
              error="Паролі не збігаються."
              visualState="error"
            />
          </div>
        </section>

        <section className="panel stack">
          <h2>Стани кнопок та перемикачів</h2>
          <div className="showcase-buttons">
            <button type="button" className="button button--primary">Primary · Default</button>
            <button type="button" className="button button--primary is-hover">Primary · Hover</button>
            <button type="button" className="button button--primary is-pressed">Primary · Pressed</button>
            <button type="button" className="button button--primary" disabled>Primary · Disabled</button>
            <button type="button" className="button button--primary" disabled>
              <span className="spinner" aria-hidden="true" />
              <span>Loading…</span>
            </button>
            <button type="button" className="button button--secondary">Secondary</button>
            <button type="button" className="button button--plain">Plain / Text action</button>
          </div>
        </section>

        <section className="panel stack">
          <h2>Усі сценарії помилок і системних станів</h2>
          <div className="stack">
            <AuthBanner tone="loading" title="Перевірка сеансу" message="Перевіряємо сеанс… Завантажуємо твій профіль." />
            <AuthBanner tone="error" title="Невалідний email" message="Перевір формат пошти, наприклад student@univ.ua." />
            <AuthBanner tone="error" title="Вже зареєстрований email (симуляція UI)" message="Схоже, акаунт із цією поштою вже існує. Спробуй увійти або відновити пароль." action={<a className="chip" href="#dev-auth-preview/screen-03">Увійти</a>} />
            <AuthBanner tone="error" title="Закороткий пароль" message="Пароль має містити щонайменше 6 символів." />
            <AuthBanner tone="error" title="Паролі не збігаються" message="Перевір обидва поля пароля — вони мають бути однаковими." />
            <AuthBanner tone="error" title="Невірні дані для входу" message="Перевір email і пароль." action={<a className="chip" href="#dev-auth-preview/screen-06">Забули пароль?</a>} />
            <AuthBanner tone="error" title="Пошту не підтверджено" message="Спочатку підтвердь email за посиланням із листа." />
            <AuthBanner tone="error" title="Немає з’єднання" message="Supabase тимчасово недоступний. Перевір з’єднання й повтори." action={<button type="button" className="chip">Повторити</button>} />
            <AuthBanner tone="error" title="Прострочене або недійсне посилання" message="Посилання недійсне, прострочене або вже використане. Відкрий його в браузері, де зробили запит, або запроси новий лист." action={<a className="chip" href="#dev-auth-preview/screen-06">Запросити нове посилання</a>} />
            <AuthBanner tone="error" title="Обмеження запитів (Rate limit)" message="Забагато спроб. Зачекай трохи й повтори." />
            <AuthBanner tone="error" title="Загальна помилка" message="Не вдалося виконати дію. Повтори спробу." />
            <AuthBanner tone="success" title="Успіх" message="Пошту підтверджено! Тепер можеш перейти до анкети." />
          </div>
        </section>
      </div>
    </main>
  )
}

export default function AuthUiShowcase({ subpath }: { subpath?: string }) {
  const cleanMode = subpath?.endsWith('/clean')
  const rawId = (subpath?.replace(/\/clean$/, '') || 'screen-01') as PreviewId
  const active: PreviewId = previewOptions.some((item) => item.id === rawId) ? rawId : 'screen-01'
  const [email, setEmail] = useState('solomiia@univ.ua')
  const [password, setPassword] = useState('Stukk2026')
  const [confirm, setConfirm] = useState('Stukk2026')

  function renderActive() {
    switch (active) {
      case 'screen-01':
        return (
          <main className="screen entry">
            <header className="entry__header">
              <Wordmark />
              <span className="tag entry__badge">лише для студентів</span>
            </header>
            <EntryDoors />
            <h1>Хто там<span>?</span></h1>
            <p className="entry__description">
              Студенти шукають співмешканців.<br />Постукай — і дізнайся, чи вам по дорозі.
            </p>
            <div className="entry__actions">
              <a className="button button--primary" href="#dev-auth-preview/screen-02">Створити акаунт</a>
              <a className="button button--secondary" href="#dev-auth-preview/screen-03">Увійти</a>
              <button type="button" className="button button--plain">Спробувати з демопрофілем</button>
            </div>
          </main>
        )
      case 'screen-02':
        return (
          <AuthShell
            backHref="#dev-auth-preview/screen-01"
            title="Створити акаунт"
            subtitle="Зареєструйся за поштою, щоб заповнити анкету та шукати сусідів."
          >
            <AuthModeSwitch active="sign-up" />
            <form className="panel stack auth-form" onSubmit={(event) => event.preventDefault()} noValidate>
              <EmailInput
                value={email}
                onChange={setEmail}
                hint="Підійде студентська або особиста пошта, до якої маєш доступ."
              />
              <PasswordInput
                label="Пароль"
                value={password}
                onChange={setPassword}
                showRequirements
                autoComplete="new-password"
              />
              <PasswordInput
                label="Повтори пароль"
                name="confirmPassword"
                value={confirm}
                onChange={setConfirm}
                matchesTarget={password}
                autoComplete="new-password"
              />
              <p className="field-hint">Після реєстрації ми надішлемо лист для підтвердження пошти.</p>
              <SubmitButton label="Створити акаунт" busyLabel="Створюємо…" />
            </form>
            <div className="auth-links">
              <p className="muted">Вже є акаунт? <a className="auth-inline-link" href="#dev-auth-preview/screen-03">Увійти</a></p>
            </div>
          </AuthShell>
        )
      case 'screen-03':
        return (
          <AuthShell
            backHref="#dev-auth-preview/screen-01"
            title="Увійти"
            subtitle="Повертайся до свого профілю, пошуку співмешканців і чатів."
          >
            <AuthModeSwitch active="sign-in" />
            <form className="panel stack auth-form" onSubmit={(event) => event.preventDefault()} noValidate>
              <EmailInput value={email} onChange={setEmail} />
              <PasswordInput label="Пароль" value={password} onChange={setPassword} />
              <div className="auth-form__row">
                <a className="auth-inline-link" href="#dev-auth-preview/screen-06">Забули пароль?</a>
              </div>
              <SubmitButton label="Увійти" busyLabel="Входимо…" />
            </form>
            <div className="auth-links">
              <p className="muted">Ще немає акаунта? <a className="auth-inline-link" href="#dev-auth-preview/screen-02">Створити акаунт</a></p>
            </div>
          </AuthShell>
        )
      case 'screen-04':
        return <Screen04InteractivePreview />
      case 'screen-05':
        return (
          <AuthShell
            backHref="#dev-auth-preview/screen-01"
            title="Пошту підтверджено!"
            subtitle="Твій акаунт активовано. Пора створити студентський профіль."
          >
            <AuthStatusCard
              tone="success"
              icon="check"
              title="Акаунт готовий"
              statusText="Пошту підтверджено."
              description="Заповни 6-крокову анкету — ми врахуємо твій ритм дня, побут і бюджет для точного підбору."
            >
              <a className="button button--primary" href="#dev-auth-preview/screen-10">Перейти до анкети</a>
              <a className="button button--secondary" href="#dev-auth-preview/screen-01">До профілю</a>
            </AuthStatusCard>
          </AuthShell>
        )
      case 'screen-06':
        return (
          <AuthShell
            backHref="#dev-auth-preview/screen-03"
            title="Відновлення пароля"
            subtitle="Введи email акаунта — якщо він існує, ми надішлемо посилання для нового пароля."
          >
            <form className="panel stack auth-form" onSubmit={(event) => event.preventDefault()} noValidate>
              <EmailInput value={email} onChange={setEmail} />
              <SubmitButton label="Надіслати лист" busyLabel="Надсилаємо…" />
            </form>
            <div className="auth-links">
              <a className="button button--secondary" href="#dev-auth-preview/screen-03">Повернутися до входу</a>
            </div>
          </AuthShell>
        )
      case 'screen-07':
        return <Screen07InteractivePreview />
      case 'screen-08':
        return (
          <AuthShell
            backHref="#dev-auth-preview/screen-01"
            title="Новий пароль"
            subtitle="Придумай надійний пароль, який відрізняється від попереднього."
          >
            <form className="panel stack auth-form" onSubmit={(event) => event.preventDefault()} noValidate>
              <PasswordInput
                label="Новий пароль"
                value={password}
                onChange={setPassword}
                showRequirements
                autoComplete="new-password"
              />
              <PasswordInput
                label="Повтори пароль"
                name="confirmPassword"
                value={confirm}
                onChange={setConfirm}
                matchesTarget={password}
                autoComplete="new-password"
              />
              <SubmitButton label="Зберегти пароль" busyLabel="Зберігаємо…" />
            </form>
          </AuthShell>
        )
      case 'screen-09':
        return (
          <AuthShell
            backHref="#dev-auth-preview/screen-01"
            title="Пароль успішно змінено"
            subtitle="Твій новий пароль уже діє."
          >
            <AuthStatusCard
              tone="success"
              icon="check"
              title="Доступ оновлено"
              statusText="Пароль оновлено."
              description="Ти вже авторизований/-а у своєму акаунті. Можеш переходити до профілю або пошуку."
            >
              <a className="button button--primary" href="#dev-auth-preview/screen-01">До профілю</a>
              <a className="button button--secondary" href="#dev-auth-preview/screen-01">На головну</a>
            </AuthStatusCard>
          </AuthShell>
        )
      case 'screen-10':
        return (
          <AuthShell
            backHref="#dev-auth-preview/screen-01"
            title="Продовження анкети"
            subtitle="Сеанс перевірено. Прогрес анкети відновлено з локальної чернетки."
          >
            <ResumeOnboardingCard
              step={2}
              serverProfile={{
                display_name: 'Соломія',
                university_id: '79',
                study_city_id: 'UA80000000000093317',
                target_city_id: null,
                onboarding_completed: false,
              }}
              secondaryAction={<a className="button button--secondary" href="#dev-auth-preview/screen-01">На головну</a>}
            />
          </AuthShell>
        )
      case 'states':
        return <ComponentsAndStatesBoard />
    }
  }

  return (
    <div className="app showcase-app">
      {!cleanMode && (
        <aside className="showcase-toolbar" aria-label="Навігація ізольованого прев’ю">
          <div className="showcase-toolbar__top">
            <span className="tag">Isolated Dev UI Preview · No Real Auth</span>
            <a className="chip" href="#home">Повернутися в застосунок</a>
          </div>
          <nav className="showcase-toolbar__nav">
            {previewOptions.map((option) => (
              <a
                key={option.id}
                href={`#dev-auth-preview/${option.id}`}
                className={`chip${active === option.id ? ' chip--active' : ''}`}
              >
                {option.label}
              </a>
            ))}
          </nav>
        </aside>
      )}
      {renderActive()}
    </div>
  )
}
