import { useState } from 'react'
import { FilterBar, Segments } from '../components/Controls'
import { Wordmark } from '../components/Navigation'
import { Avatar, StudentCard, StudentRow } from '../components/Student'
import { getCompatibility } from '../data/compatibility'
import { isDiscoverable, students } from '../data/demo'
import type { DemoState } from '../types/demo'
import StudentComparisonPage from './StudentComparisonPage'

const comparisonLimit = 2

const cities = [...new Set(students.map((student) => student.targetCity))].sort((a, b) => a.localeCompare(b, 'uk'))

const tabs = [
  { value: 'recommended', label: 'Рекомендовані' }, { value: 'catalog', label: 'Каталог' }, { value: 'saved', label: 'Збережені' },
] as const

type Tab = typeof tabs[number]['value']

export default function DoorsPage({ state, accountDemo, requests, tab, comparing, onKnock, onSave, onSkip, onResetSkips, onDismiss }: {
  accountDemo: boolean
  state: DemoState; requests: boolean; tab: Tab; comparing: boolean;
  onKnock: (id: string) => void; onSave: (id: string) => void; onSkip: (id: string) => void;
  onResetSkips: () => void; onDismiss: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('')
  const [active, setActive] = useState(true)
  const [requestType, setRequestType] = useState<'incoming' | 'outgoing'>('incoming')
  const [comparisonIds, setComparisonIds] = useState<string[]>([])
  const eligible = students.filter((student) => !student.hidden && !state.blocked.includes(student.id))
  const results = eligible.map((student) => ({ student, fit: getCompatibility(state.profile, student) }))
  const recommended = results.filter(({ student }) => isDiscoverable(student) &&
    !state.skipped.includes(student.id) && !state.matches.includes(student.id) && !state.outgoing.includes(student.id))
    .sort((a, b) => Number(a.fit.blocking) - Number(b.fit.blocking) || (b.fit.score ?? -1) - (a.fit.score ?? -1))
  const selected = recommended[0]
  const incoming = eligible.filter((student) => student.knockedFirst && !state.matches.includes(student.id) && !state.dismissed.includes(student.id))
  const outgoing = eligible.filter((student) => state.outgoing.includes(student.id))
  const shown = tab === 'saved' ? results.filter(({ student }) => state.saved.includes(student.id)) :
    results.filter(({ student }) => (!city || student.targetCity === city) && (!active || student.status === 'active') &&
      [student.name, student.major, student.targetCity, student.university].join(' ').toLocaleLowerCase('uk').includes(query.trim().toLocaleLowerCase('uk')))
  const canSelect = tab === 'saved' && shown.length >= comparisonLimit
  const comparison = tab === 'saved' ? comparisonIds
    .map((id) => shown.find(({ student }) => student.id === id))
    .filter((entry) => entry !== undefined) : []
  const [first, second] = comparison

  function selectForComparison(id: string, checked: boolean) {
    setComparisonIds((current) => {
      if (!checked) return current.filter((selectedId) => selectedId !== id)
      return current.length < comparisonLimit && !current.includes(id) ? [...current, id] : current
    })
  }

  if (comparing) return <StudentComparisonPage pair={first && second ? [first, second] : undefined} />

  const searchHref = accountDemo ? '#doors/recommended' : '#doors'
  const requestsHref = accountDemo ? '#doors/requests/demo' : '#doors/requests'
  return <main className="doors">
    <header className="section-header"><Wordmark />
      <a className={`chip ${requests ? 'chip--active' : ''}`} href={requests ? searchHref : requestsHref}>
        {requests ? 'До пошуку' : `Запити${incoming.length ? ` · ${incoming.length}` : ''}`}
      </a>
    </header>
    <section className="content-pad stack">
      {accountDemo && <a className="chip" href="#doors">До студентів Stukk</a>}
      <h1 className="page-title">{requests ? 'Запити' : 'Двері'}{accountDemo && ' · демо'}</h1>
      {requests ? <Segments label="Тип запитів" items={[{ value: 'incoming', label: 'Отримані' }, { value: 'outgoing', label: 'Надіслані' }]} value={requestType} onChange={setRequestType} /> :
        <Segments label="Пошук співмешканців" items={tabs} value={tab} onChange={(value) => { window.location.hash = `doors/${value}` }} />}
    </section>

    {requests ? <section className="content-pad stack">
      {(requestType === 'incoming' ? incoming : outgoing).map((student) => {
        const matched = state.matches.includes(student.id)
        return <article className="panel request-row" key={student.id}>
          <a className="name-link" href={`#student/${student.id}/requests`}><Avatar profile={student} /><strong>{student.name}, {student.age}</strong></a>
          {requestType === 'incoming' ? <div className="item-tags">
            <button type="button" className="chip chip--active" onClick={() => onKnock(student.id)}>Постукати у відповідь</button>
            <button type="button" className="chip" onClick={() => onDismiss(student.id)}>Відхилити</button>
          </div> : matched ? <a className="chip chip--active" href={`#chat/person/${student.id}`}>До чату</a> : <span className="tag">Очікує відповіді</span>}
        </article>
      })}
      {!(requestType === 'incoming' ? incoming : outgoing).length && <p className="empty-state">Тут поки немає запитів.</p>}
    </section> : tab === 'recommended' ? selected ? <StudentCard key={selected.student.id} student={selected.student} fit={selected.fit}
      saved={state.saved.includes(selected.student.id)}
      onKnock={() => onKnock(selected.student.id)} onSave={() => onSave(selected.student.id)} onSkip={() => onSkip(selected.student.id)} />
      : <section className="content-pad stack"><p className="empty-state">Ти переглянув/-ла всі доступні рекомендації.</p>
        {state.skipped.length > 0 && <button type="button" className="button button--secondary" onClick={onResetSkips}>Переглянути пропущених знову</button>}
        <a className="button button--primary" href="#doors/catalog">Відкрити каталог студентів</a>
      </section>
      : <section className="content-pad stack">
        {tab === 'catalog' && <FilterBar queryLabel="Пошук студентів" cityLabel="Місто" placeholder="Ім’я, місто, спеціальність"
          choices={cities} query={query} city={city} onQuery={setQuery} onCity={setCity}>
          <label className="toggle-field"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />Лише активні</label>
        </FilterBar>}
        {tab === 'saved' && (canSelect ? <section className="panel" aria-label="Вибір студентів для порівняння">
          <h2>Порівняння студентів</h2>
          <p className="muted" role="status">Вибрано {comparison.length}/{comparisonLimit}.{' '}
            {second ? 'Щоб змінити вибір, зніми одну позначку.' : 'Обери два профілі зі списку.'}</p>
          <div className="compare-actions">
            <button type="button" className="chip chip--active" disabled={!second}
              onClick={() => { window.location.hash = 'doors/saved/compare' }}>Порівняти</button>
            {first && <button type="button" className="chip" onClick={() => setComparisonIds([])}>Скасувати вибір</button>}
          </div>
        </section> : <p className="empty-state">Збережи щонайменше два профілі, щоб порівняти їх.</p>)}
        <div className="card-list">
          {shown.map(({ student, fit }) => {
            const checked = comparisonIds.includes(student.id)
            return <StudentRow key={student.id} student={student} fit={fit}
              href={`#student/${student.id}/${tab}`} saved={state.saved.includes(student.id)} onSave={() => {
                if (checked) selectForComparison(student.id, false)
                onSave(student.id)
              }} selection={canSelect && <label className="toggle-field">
                <input type="checkbox" checked={checked} disabled={Boolean(second) && !checked}
                  aria-label={`Для порівняння: ${student.name}`}
                  onChange={(event) => selectForComparison(student.id, event.target.checked)} />Для порівняння
              </label>} />
          })}
        </div>
        {tab === 'catalog' && !shown.length && <p className="empty-state">Студентів за цими фільтрами не знайдено.</p>}
      </section>}
  </main>
}
