import { useEffect, useRef, useState } from 'react'
import { Segments } from '../components/Controls'
import DirectAvatar from '../components/DirectAvatar'
import DiscoveryNotice from '../components/DiscoveryNotice'
import { Wordmark } from '../components/Navigation'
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
    if (pending.current) return
    version.current++
    pending.current = id
    setBusy(true)
    setActionError('')
    const result = await sendKnock(userId, id, dismiss)
    if (pending.current !== id) return
    pending.current = null
    setBusy(false)
    if (!result.ok) {
      setActionError(result.error.message)
    } else if (result.data) {
      window.location.hash = 'chat/direct/' + result.data
    } else {
      setStudents((current) => current?.flatMap((person) => {
        if (person.user_id !== id) return [person]
        return dismiss ? [] : [{ ...person, knock_state: 'outgoing' as const }]
      }))
      refresh()
    }
  }

  const shown = students?.filter((person) => !requests || person.knock_state === tab)
  const incoming = students?.filter((person) => person.knock_state === 'incoming').length
  return <>
    <div className="panel-heading">
      <a className="chip" href={requests ? '#doors' : '#doors/requests'}>
        {requests ? 'До пошуку' : `Запити${incoming ? ' · ' + incoming : ''}`}
      </a>
      <button type="button" className="chip" disabled={busy} onClick={refresh}>Оновити</button>
    </div>
    {requests && <Segments label="Тип запитів" items={tabs} value={tab} onChange={setTab} />}
    {!requests && <p className="muted">Твій профіль видно студентам. Зупинити пошук можна в налаштуваннях профілю.</p>}
    {(error || actionError) && <p role="alert" className="conflict">{actionError || error}</p>}
    {!error && !shown && <p role="status">Шукаємо студентів…</p>}
    {!error && shown?.length === 0 && <p className="empty-state">
      {requests ? 'Тут поки нічого немає.' : 'Інших студентів в активному пошуку поки немає. Заглянь сюди пізніше.'}
    </p>}
    <div className="card-list">
      {shown?.map((person) => <article className="panel" key={person.user_id}>
        <div className="name-link">
          <DirectAvatar avatar={person.avatar} />
          <div><h2>{person.display_name}</h2><p className="muted">{cityById.get(person.target_city_id)?.name}</p></div>
        </div>
        <KnockActions person={person} disabled={busy} onAction={(dismiss) => respond(person.user_id, dismiss)} />
        {person.knock_state === 'incoming' && <p className="muted">Після відхилення ви більше не зможете постукати одне до одного.</p>}
      </article>)}
    </div>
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
      <h1 className="page-title">{requests ? 'Запити' : 'Двері'}</h1>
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
