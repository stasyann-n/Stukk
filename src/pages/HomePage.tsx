import { EntryDoors } from '../components/Illustrations'
import { Wordmark } from '../components/Navigation'

export default function HomePage() {
  return (
    <main className="screen entry">
      <header className="entry__header">
        <Wordmark />
        <span className="tag entry__badge">лише для студентів</span>
      </header>

      <EntryDoors />
      <h1>Хто там<span>?</span></h1>
      <p className="entry__description">
        Студенти шукають співмешканців.<br />
        Постукай — і дізнайся, чи вам по дорозі.
      </p>

      <div className="entry__actions">
        <a className="button button--primary" href="#rules">Увійти зі студентською поштою</a>
        <a className="button button--plain" href="#doors">У мене вже є акаунт</a>
      </div>
    </main>
  )
}
