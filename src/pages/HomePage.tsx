import { EntryDoors } from '../components/Illustrations'
import { Wordmark } from '../components/Navigation'

export default function HomePage({ hasProfile, hasDraft, onDemo, account, checking, sessionError }: {
  hasProfile: boolean; hasDraft: boolean; onDemo?: () => void; account: boolean; checking?: boolean; sessionError?: string
}) {
  return (
    <main className="screen entry">
      <header className="entry__header"><Wordmark /><span className="tag entry__badge">лише для студентів</span></header>
      <EntryDoors />
      <h1>Хто там<span>?</span></h1>
      <p className="entry__description">Студенти шукають співмешканців.<br />Постукай — і дізнайся, чи вам по дорозі.</p>
      {!hasProfile && <AboutCard />}
      <div className="entry__actions">
        <a className="button button--primary" href={hasProfile ? '#doors' : '#rules'}>{hasProfile ? 'Відкрити двері' : hasDraft ? 'Продовжити анкету' : 'Створити студентський профіль'}</a>
        {!hasProfile && !hasDraft && onDemo && <button type="button" className="button button--plain" onClick={onDemo}>Спробувати з демопрофілем</button>}
        {account ? <a className="button button--plain" href="#me">Мій акаунт</a> : <>
          <a className="button button--secondary" href="#auth/sign-in">Увійти</a>
          <a className="button button--plain" href="#auth/sign-up">Створити акаунт</a>
          {checking && <span className="muted" role="status">Перевіряємо сеанс…</span>}
          {sessionError && <p className="conflict" role="alert">{sessionError}</p>}
        </>}
      </div>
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
