import { useEffect, useRef, useState } from 'react'
import { AvatarArt } from '../components/AvatarPreview'
import { Segments } from '../components/Controls'
import DirectAvatar from '../components/DirectAvatar'
import DiscoveryNotice from '../components/DiscoveryNotice'
import { CandidateDoor } from '../components/Illustrations'
import { Wordmark } from '../components/Navigation'
import SwipeDeck, { SwipeHints } from '../components/SwipeDeck'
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

function AccountCard({ person }: { person: Candidate }) {
  const avatar = migrateAvatar(person.avatar)
  const city = cityById.get(person.target_city_id)?.name
  return <>
    {avatar ? <div className={`candidate__portrait tone-${avatar.tone}`}><AvatarArt avatar={avatar} /></div> :
      <CandidateDoor tone="lavender" />}
    <div className="candidate__body">
      <div className="candidate__score"><span className="fit-label">
        {person.knock_state === 'incoming' ? 'Вхідний стук' : 'Активно шукає'}
      </span></div>
      <h2>{person.display_name}</h2>
      {city && <p className="candidate__study">Шукає житло · {city}</p>}
    </div>
  </>
}

function canKnock(person: Candidate) {
  return person.knock_state === 'available' || person.knock_state === 'incoming'
}

function AccountDeck({ students, sending, onKnock }: {
  students: Candidate[]; sending: boolean; onKnock: (id: string) => Promise<boolean>
}) {
  // Skipping is temporary. Dismissing a request on the server permanently prevents future knocks.
  const [skipped, setSkipped] = useState<string[]>([])
  const [person, next] = students.filter((item) => canKnock(item) && !skipped.includes(item.user_id))
  if (!person) return students.some(canKnock) ?
    <button className="button button--secondary" type="button" onClick={() => setSkipped([])}>Переглянути пропущених знову</button> : null
  return <SwipeDeck key={person.user_id} name={person.display_name} incoming={person.knock_state === 'incoming'} sending={sending}
    next={next && <AccountCard person={next} />}
    onSkip={() => setSkipped((ids) => [...ids, person.user_id])} onKnock={() => onKnock(person.user_id)}>
    <AccountCard person={person} />
  </SwipeDeck>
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

function StudentDirectory({ userId, requests }: { userId: string; requests: boolean }) {
  const [tab, setTab] = useState<typeof tabs[number]['value']>('incoming')
  const [view, setView] = useState<typeof views[number]['value']>('cards')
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

  async function respond(id: string, dismiss: boolean) {
    if (pending.current) return false
    version.current++
    pending.current = id
    setBusy(true)
    setActionError('')
    const result = await sendKnock(userId, id, dismiss)
    if (pending.current !== id) return false
    pending.current = null
    setBusy(false)
    if (!result.ok) {
      setActionError(result.error.message)
      return false
    }
    if (result.data) {
      window.location.hash = 'chat/direct/' + result.data
    } else {
      setStudents((current) => current?.flatMap((person) => {
        if (person.user_id !== id) return [person]
        return dismiss ? [] : [{ ...person, knock_state: 'outgoing' as const }]
      }))
      refresh()
    }
    return true
  }

  const shown = students?.filter((person) => !requests || person.knock_state === tab)
  const cards = !requests && view === 'cards'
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
    {!requests && Boolean(students?.length) &&
      <Segments label="Вигляд пошуку" items={views} value={view} onChange={setView} />}
    {(error || actionError) && <p role="alert" className="conflict">{actionError || error}</p>}
    {!error && !shown && <p role="status">Шукаємо студентів…</p>}
    {!error && shown?.length === 0 && <p className="empty-state">
      {requests ? 'Тут поки нічого немає.' : 'Інших студентів в активному пошуку поки немає. Заглянь сюди пізніше.'}
    </p>}
    {cards && students && <AccountDeck students={students} sending={busy} onKnock={(id) => respond(id, false)} />}
    {Boolean(rows?.length) && <div className="card-list">
      {rows?.map((person) => <article className="panel" key={person.user_id}>
        <div className="name-link">
          <DirectAvatar avatar={person.avatar} />
          <div><h2>{person.display_name}</h2><p className="muted">{cityById.get(person.target_city_id)?.name}</p></div>
        </div>
        <KnockActions person={person} disabled={busy} onAction={(dismiss) => respond(person.user_id, dismiss)} />
        {person.knock_state === 'incoming' && <p className="muted">Після відхилення ви більше не зможете постукати одне до одного.</p>}
      </article>)}
    </div>}
    {!requests && <p className="muted">Твій профіль видно студентам. Зупинити пошук можна в налаштуваннях профілю.</p>}
  </>
}

export default function AccountDoors({ userId, requests }: { userId: string; requests: boolean }) {
  const discovery = useDiscoveryControls()
  if (!discovery) return null
  return <main className="doors">
    <header className="section-header">
      <Wordmark />
      <a className="chip" href="#doors/recommended">Демоанкети</a>
    </header>
    <section className="content-pad stack">
      <div className="panel-heading">
        <h1 className="page-title">{requests ? 'Запити' : 'Двері'}</h1>
        {!requests && <SwipeHints />}
      </div>
      {isDiscoverable(discovery.profile) ? <StudentDirectory key={String(requests)} userId={userId} requests={requests} /> :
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
