import { useState } from 'react'
import { ComparisonSelection, comparisonLimit } from '../components/ComparisonSelection'
import { FilterBar, Segments } from '../components/Controls'
import { Wordmark } from '../components/Navigation'
import { Avatar, StudentCard, StudentRow } from '../components/Student'
import SwipeDeck, { SwipeEmpty, SwipeHints } from '../components/SwipeDeck'
import { useSwipeQueue } from '../components/useSwipeQueue'
import { getCompatibility } from '../data/compatibility'
import { isDiscoverable, students } from '../data/demo'
import type { DemoState } from '../types/demo'
import StudentComparisonPage from './StudentComparisonPage'

const cities = [...new Set(students.map((student) => student.targetCity))].sort((a, b) => a.localeCompare(b, 'uk'))

const tabs = [
  { value: 'recommended', label: 'Рекомендовані' }, { value: 'catalog', label: 'Каталог' }, { value: 'saved', label: 'Збережені' },
] as const

type Tab = typeof tabs[number]['value']

export const initialDoorFilters = { query: '', city: '', active: true }
type DoorFilters = typeof initialDoorFilters

export default function DoorsPage({ state, accountDemo, requests, tab, filters, onFilter, comparing, comparisonIds, onSelect, onKnock, onSave, onSkip, onUndoSkip, onResetSkips, onDismiss }: {
  filters: DoorFilters; onFilter: (filters: DoorFilters) => void
  accountDemo: boolean; comparisonIds: string[]; onSelect: (ids: string[]) => void
  state: DemoState; requests: boolean; tab: Tab; comparing: boolean;
  onKnock: (id: string) => void; onSave: (id: string) => void; onSkip: (id: string) => void;
  onUndoSkip: (id: string) => void; onResetSkips: () => void; onDismiss: (id: string) => void
}) {
  const { query, city, active } = filters
  const [requestType, setRequestType] = useState<'incoming' | 'outgoing'>('incoming')
  const eligible = students.filter((student) => !student.hidden && !state.blocked.includes(student.id))
  const results = eligible.map((student) => ({ student, fit: getCompatibility(state.profile, student) }))
  const recommended = results.filter(({ student }) => isDiscoverable(student) &&
    !state.matches.includes(student.id) && !state.outgoing.includes(student.id))
    .sort((a, b) => Number(a.fit.blocking) - Number(b.fit.blocking) || (b.fit.score ?? -1) - (a.fit.score ?? -1))
  const queue = useSwipeQueue(recommended, ({ student }) => student.id, state.skipped, onUndoSkip)
  const { current: selected, next } = queue
  const incoming = eligible.filter((student) => student.knockedFirst && !state.matches.includes(student.id) && !state.dismissed.includes(student.id))
  const outgoing = eligible.filter((student) => state.outgoing.includes(student.id))
  const shown = tab === 'saved' ? results.filter(({ student }) => state.saved.includes(student.id)) :
    results.filter(({ student }) => (!city || student.targetCity === city) && (!active || student.status === 'active') &&
      [student.name, student.major, student.targetCity, student.university].join(' ').toLocaleLowerCase('uk').includes(query.trim().toLocaleLowerCase('uk')))
  const candidates = comparisonIds.flatMap((id) => shown.filter(({ student }) => student.id === id))
  const available = shown.filter(({ student }) => !comparisonIds.includes(student.id))
  const selection = { candidates, available, onSelect }
  const full = candidates.length === comparisonLimit

  if (comparing) return <StudentComparisonPage profile={state.profile} selection={selection} accountDemo={accountDemo} />

  const searchHref = accountDemo ? '#doors/recommended' : '#doors'
  const requestsHref = accountDemo ? '#doors/requests/demo' : '#doors/requests'
  return <main className="doors">
    <header className="section-header"><Wordmark />
      {accountDemo && <a className="chip demo-return" href="#doors" aria-label="До студентів Stukk">До студентів</a>}
      <a className={`chip ${requests ? 'chip--active' : ''}`} href={requests ? searchHref : requestsHref}>
        {requests ? 'До пошуку' : `Запити${incoming.length ? ` · ${incoming.length}` : ''}`}
      </a>
    </header>
    <section className="content-pad stack">
      <div className="panel-heading">
        <h1 className="page-title">{requests ? 'Запити' : 'Двері'}{accountDemo && ' · демо'}</h1>
        {!requests && tab === 'recommended' && selected && <SwipeHints />}
      </div>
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
    </section> : tab === 'recommended' ? selected ? <SwipeDeck cardId={selected.student.id}
      name={`${selected.student.name}, ${selected.student.age}`} href={`#student/${selected.student.id}/doors`}
      restored={queue.restored} onUndo={queue.undo}
      next={next && <StudentCard {...next} />}
      bookmark={{ saved: state.saved.includes(selected.student.id), onSave: () => onSave(selected.student.id) }}
      onKnock={() => onKnock(selected.student.id)} onSkip={() => onSkip(selected.student.id)}>
      <StudentCard {...selected} />
    </SwipeDeck>
      : <SwipeEmpty onUndo={queue.undo} onReset={() => { queue.reset(); onResetSkips() }}>
        <a className="button button--plain" href="#doors/catalog">Відкрити каталог студентів</a>
      </SwipeEmpty>
      : <section className="content-pad stack">
        {tab === 'catalog' && <FilterBar queryLabel="Пошук студентів" cityLabel="Місто" placeholder="Ім’я, місто, спеціальність"
          choices={cities} query={query} city={city}
          onQuery={(query) => onFilter({ ...filters, query })} onCity={(city) => onFilter({ ...filters, city })}>
          <label className="toggle-field"><input type="checkbox" checked={active} onChange={(event) => onFilter({ ...filters, active: event.target.checked })} />Лише активні</label>
        </FilterBar>}
        {tab === 'saved' && <ComparisonSelection selection={selection} />}
        <div className="card-list">
          {shown.map(({ student, fit }) => {
            const checked = comparisonIds.includes(student.id)
            return <StudentRow key={student.id} student={student} fit={fit}
              href={`#student/${student.id}/${tab}`} saved={state.saved.includes(student.id)} onSave={() => onSave(student.id)}
              selection={tab === 'saved' && <label className="toggle-field">
                <input type="checkbox" checked={checked} disabled={full && !checked}
                  aria-label={`Для порівняння: ${student.name}`}
                  onChange={() => onSelect(checked ? comparisonIds.filter((id) => id !== student.id) : [...comparisonIds, student.id])} />
                {checked ? 'У порівнянні' : 'Для порівняння'}
              </label>} />
          })}
        </div>
        {tab === 'catalog' && !shown.length && <p className="empty-state">Студентів за цими фільтрами не знайдено.</p>}
      </section>}
  </main>
}
