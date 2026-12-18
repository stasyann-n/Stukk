import { useEffect, useRef, useState } from 'react'
import { AvatarArt } from '../components/AvatarPreview'
import { Segments } from '../components/Controls'
import DirectAvatar from '../components/DirectAvatar'
import DiscoveryNotice from '../components/DiscoveryNotice'
import Icon from '../components/Icon'
import { CandidateDoor } from '../components/Illustrations'
import { Wordmark } from '../components/Navigation'
import SwipeDeck, { SwipeEmpty, SwipeHints } from '../components/SwipeDeck'
import { useSwipeQueue } from '../components/useSwipeQueue'
import { migrateAvatar } from '../data/avatar'
import { cityById } from '../data/catalogs'
import { isDiscoverable } from '../data/demo'
import { listStudents, sendKnock } from '../data/knocks'
import type { Candidate } from '../types/knocks'
import { useDiscoveryControls } from '../useDiscovery'

const tabs = [
  { value: 'incoming', label: 'Отримані' },
  { value: 'outgoing', label: 'Надіслані' },
  { value: 'matched', label: 'Збіги' },
] as const

const views = [{ value: 'cards', label: 'Картки' }, { value: 'list', label: 'Список' }] as const
type View = typeof views[number]['value']
type OnMatch = (student: Candidate, conversationId: string) => void

// Keep the browsing session when a student visits Requests and comes back.
function useAccountSearch() {
  const [view, setView] = useState<View>('cards')
  const [skipped, setSkipped] = useState<string[]>([])
  return { view, setView, skipped, setSkipped }
}

type AccountSearch = ReturnType<typeof useAccountSearch>

function AccountCard({ person }: { person: Candidate }) {
  const avatar = migrateAvatar(person.avatar)
  const city = cityById.get(person.target_city_id)?.name
  return <>
    <div className="candidate__art">
      {avatar ? <div className={`candidate__portrait tone-${avatar.tone}`}><AvatarArt avatar={avatar} /></div> :
        <CandidateDoor tone="lavender" />}
    </div>
    <div className="candidate__body candidate__body--account">
      <div className="candidate__score"><span className="fit-label">
        {person.knock_state === 'incoming' ? 'Вхідний стук' : 'Активно шукає'}
      </span></div>
      <h2>{person.display_name}</h2>
      {city && <p className="candidate__city"><Icon name="location" />Шукає житло · {city}</p>}
    </div>
  </>
}

function canKnock(person: Candidate) {
  return person.knock_state === 'available' || person.knock_state === 'incoming'
}

function AccountDeck({ students, sending, onKnock, search, onClearError }: {
  students: Candidate[]; sending: boolean; onKnock: (person: Candidate) => Promise<boolean>
  search: AccountSearch; onClearError: () => void
}) {
  const { skipped, setSkipped, view, setView } = search
  const queue = useSwipeQueue(students.filter(canKnock), (item) => item.user_id, skipped, (id) => {
    onClearError()
    setSkipped((ids) => ids.filter((item) => item !== id))
  })
  const { current: person, next } = queue
  const cards = view === 'cards'
  return <>
    <div className="panel-heading swipe-views">
      <Segments label="Вигляд пошуку" items={views} value={view} onChange={setView} />
      {cards && person && <SwipeHints />}
    </div>
    {cards && person && <SwipeDeck cardId={person.user_id} name={person.display_name}
      incoming={person.knock_state === 'incoming'} sending={sending} restored={queue.restored} onUndo={queue.undo}
      next={next && <AccountCard person={next} />}
      onSkip={() => { onClearError(); setSkipped((ids) => [...ids, person.user_id]) }}
      onKnock={() => onKnock(person)}>
      <AccountCard person={person} />
    </SwipeDeck>}
    {cards && !person && <SwipeEmpty onUndo={queue.undo} onReset={() => { queue.reset(); setSkipped([]) }} />}
  </>
}

function KnockActions({ person, disabled, onAction }: {
  person: Candidate; disabled: boolean; onAction: (dismiss: boolean) => void
}) {
  if (person.conversation_id) return <a className="chip chip--active" href={`#chat/direct/${person.conversation_id}`}>До чату</a>
  if (person.knock_state === 'outgoing') return <span className="tag">Очікує відповіді</span>
  const incoming = person.knock_state === 'incoming'
  return <div className="item-tags">
    <button className="chip chip--active" type="button" disabled={disabled} onClick={() => onAction(false)}>
      {incoming ? 'Постукати у відповідь' : 'Постукати'}
    </button>
    {incoming && <button className="chip" type="button" disabled={disabled} onClick={() => onAction(true)}>Відхилити</button>}
  </div>
}

type AccountDoorsProps = { userId: string; requests: boolean; onMatch: OnMatch }

function StudentDirectory({ userId, requests, search, onMatch }: AccountDoorsProps & { search: AccountSearch }) {
  const [tab, setTab] = useState<typeof tabs[number]['value']>('incoming')
  const [students, setStudents] = useState<Candidate[]>()
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const version = useRef(0)
  const pending = useRef<string | null>(null)
  const refresh = () => { setActionError(''); setAttempt((n) => n + 1) }

  useEffect(() => () => { pending.current = null }, [requests, userId])

  useEffect(() => {
    async function load() {
      if (pending.current) return
      const request = ++version.current
      const result = await listStudents()
      if (request !== version.current) return
      if (result.ok) setStudents(result.data)
      setError(result.ok ? '' : result.error.message)
    }
    void load()
    const timer = window.setInterval(() => { if (!document.hidden) void load() }, 30_000)
    window.addEventListener('focus', load)
    window.addEventListener('online', load)
    return () => {
      version.current++
      window.clearInterval(timer)
      window.removeEventListener('focus', load)
      window.removeEventListener('online', load)
    }
  }, [attempt, userId, requests])

  async function respond(person: Candidate, dismiss: boolean) {
    if (pending.current || !canKnock(person)) return false
    const id = person.user_id
    version.current++
    pending.current = id
    setBusy(true)
    setActionError('')
    const result = await sendKnock(userId, id, dismiss)
    if (pending.current !== id) return false
    pending.current = null
    setBusy(false)
    if (!result.ok) {
      setActionError(dismiss ? result.error.message : `Не вдалося підтвердити стук. ${result.error.message} Можна постукати ще раз.`)
      return false
    }
    const room = result.data
    setStudents((current) => current?.flatMap((candidate) => {
      if (candidate.user_id !== id) return [candidate]
      if (room) return [{ ...candidate, knock_state: 'matched' as const, conversation_id: room }]
      return dismiss ? [] : [{ ...candidate, knock_state: 'outgoing' as const }]
    }))
    // A room ID is the server's confirmation, including simultaneous knocks.
    if (room && !dismiss) onMatch(person, room)
    else refresh()
    return true
  }

  const shown = students?.filter((person) => !requests || person.knock_state === tab)
  const cards = !requests && search.view === 'cards'
  const rows = cards ? shown?.filter((person) => !canKnock(person)) : shown
  const incoming = students?.filter((person) => person.knock_state === 'incoming').length
  return <>
    <div className="panel-heading">
      <a className="chip" href={requests ? '#doors' : '#doors/requests'}>
        {requests ? 'До пошуку' : `Запити${incoming ? ' · ' + incoming : ''}`}
      </a>
      <button type="button" className="chip" disabled={busy} onClick={refresh}>Оновити</button>
    </div>
    {requests && <Segments label="Тип запитів" items={tabs} value={tab} onChange={setTab} />}
    {(error || actionError) && <p role="alert" className="conflict">{actionError || error}</p>}
    {!error && !shown && <p role="status" className="swipe-loading">Шукаємо студентів…</p>}
    {!error && shown?.length === 0 && <p className="empty-state">
      {requests ? 'Тут поки нічого немає.' : 'Інших студентів в активному пошуку поки немає. Заглянь сюди пізніше.'}
    </p>}
    {!requests && students && students.length > 0 && <AccountDeck students={students} sending={busy}
      search={search} onKnock={(person) => respond(person, false)} onClearError={() => setActionError('')} />}
    {Boolean(rows?.length) && <div className="card-list">
      {rows?.map((person) => <article className="panel" key={person.user_id}>
        <div className="name-link">
          <DirectAvatar avatar={person.avatar} />
          <div><h2>{person.display_name}</h2><p className="muted">{cityById.get(person.target_city_id)?.name}</p></div>
        </div>
        <KnockActions person={person} disabled={busy} onAction={(dismiss) => respond(person, dismiss)} />
        {person.knock_state === 'incoming' && <p className="muted">Після відхилення ви більше не зможете постукати одне до одного.</p>}
      </article>)}
    </div>}
    {!requests && <p className="muted">Твій профіль видно студентам. Зупинити пошук можна в налаштуваннях профілю.</p>}
  </>
}

export default function AccountDoors(props: AccountDoorsProps) {
  const { requests } = props
  const search = useAccountSearch()
  const discovery = useDiscoveryControls()
  if (!discovery) return null
  return <main className="doors">
    <header className="section-header">
      <Wordmark />
      <a className="chip" href="#doors/recommended">Демоанкети</a>
    </header>
    <section className="content-pad stack">
      <h1 className="page-title">{requests ? 'Запити' : 'Двері'}</h1>
      {isDiscoverable(discovery.profile) ? <StudentDirectory key={String(requests)} {...props} search={search} /> :
        <section className="panel stack">
          <h2>Знайомся зі студентами Stukk</h2>
          <p>Постукай до студента, з яким хочеш жити. Коли він постукає у відповідь, відкриється особистий чат.</p>
          <DiscoveryNotice discovery={discovery} />
          <button className="button button--primary" type="button" disabled={!discovery.ready || discovery.saving}
            onClick={() => discovery.save({ hidden: false, status: 'active' })}>Увімкнути пошук</button>
        </section>}
    </section>
  </main>
}
