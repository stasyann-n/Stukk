import { AuthBanner, ResumeOnboardingCard } from '../components/AuthControls'
import { EntryDoors } from '../components/Illustrations'
import { Wordmark } from '../components/Navigation'
import type { Profile } from '../types/profile'

export default function HomePage({
  hasProfile,
  hasDraft,
  step = 0,
  serverProfile,
  onDemo,
  account,
  checking,
  sessionError,
}: {
  hasProfile: boolean
  hasDraft: boolean
  step?: number
  serverProfile?: Profile
  onDemo?: () => void
  account: boolean
  checking?: boolean
  sessionError?: string
}) {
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
      {!hasProfile && <AboutCard />}
      {checking && !account && (
        <div className="entry__status" role="status">
          <span className="spinner" aria-hidden="true" />
          <span>Перевіряємо сеанс…</span>
        </div>
      )}

      {sessionError && (
        <div className="entry__alert">
          <AuthBanner
            tone="error"
            title="Не вдалося перевірити сеанс"
            message={sessionError}
          />
        </div>
      )}

      {account ? (
        <div className="entry__actions">
          {!hasProfile ? (
            <ResumeOnboardingCard
              step={step}
              serverProfile={serverProfile}
              compact
              secondaryAction={<a className="button button--secondary" href="#me">Мій профіль</a>}
            />
          ) : (
            <>
              <a className="button button--primary" href="#doors">Відкрити двері</a>
              <a className="button button--secondary" href="#me">Мій профіль</a>
            </>
          )}
        </div>
      ) : (
        <div className="entry__actions">
          <a className="button button--primary" href="#auth/sign-up">Створити акаунт</a>
          <a className="button button--secondary" href="#auth/sign-in">Увійти</a>
          {hasProfile || hasDraft ? (
            <a className="button button--plain" href={hasProfile ? '#doors' : '#rules'}>
              {hasProfile ? 'Відкрити двері (демо)' : 'Продовжити демо-анкету'}
            </a>
          ) : (
            onDemo && (
              <button type="button" className="button button--plain" onClick={onDemo}>
                Спробувати з демопрофілем
              </button>
            )
          )}
        </div>
      )}
    </main>
  )
}

function AboutCard() {
  return (
    <section className="about-card" aria-labelledby="about-title">
      <h2 id="about-title">Що таке стук?</h2>
      <p>Застосунок для студентів, які шукають співмешканців: без випадкових людей і зайвих анкет.</p>
      <ul>
        <li><span>1</span>Розкажи про свої звички, бюджет і місто</li>
        <li><span>2</span>Дивись, з ким вам по дорозі, за відсотком сумісності</li>
        <li><span>3</span>Постукай у двері: якщо взаємно, відкриється чат. Або збери групу для спільного пошуку житла</li>
      </ul>
    </section>
  )
}
