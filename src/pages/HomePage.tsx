import { EntryDoors } from '../components/Illustrations'
import { Wordmark } from '../components/Navigation'

export default function HomePage({ hasProfile, hasDraft, onDemo }: { hasProfile: boolean; hasDraft: boolean; onDemo: () => void }) {
  return (
    <main className="screen entry">
      <header className="entry__header"><Wordmark /><span className="tag entry__badge">лише для студентів</span></header>
      <EntryDoors />
      <h1>Хто там<span>?</span></h1>
      <p className="entry__description">Студенти шукають співмешканців.<br />Постукай — і дізнайся, чи вам по дорозі.</p>
      <div className="entry__actions">
        <a className="button button--primary" href={hasProfile ? '#doors' : '#rules'}>{hasProfile ? 'Відкрити двері' : hasDraft ? 'Продовжити анкету' : 'Створити студентський профіль'}</a>
        {!hasProfile && !hasDraft && <button type="button" className="button button--plain" onClick={onDemo}>Спробувати з демопрофілем</button>}
      </div>
    </main>
  )
}
