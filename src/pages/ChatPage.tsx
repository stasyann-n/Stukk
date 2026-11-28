import { useEffect, useRef, useState } from 'react'
import { Segments } from '../components/Controls'
import { GroupAvatars } from '../components/GroupCard'
import { MessageBubble } from '../components/Conversation'
import { DoorMark } from '../components/Illustrations'
import Icon from '../components/Icon'
import { BackLink, Wordmark } from '../components/Navigation'
import { Avatar, Score } from '../components/Student'
import { getCompatibility } from '../data/compatibility'
import { groupKey, me, personalKey, studentById } from '../data/demo'
import type { DemoState, Group, Student } from '../types/demo'

const tabs = [{ value: 'all', label: 'Усі' }, { value: 'person', label: 'Особисті' }, { value: 'group', label: 'Групові' }] as const
const suggestions = ['Як ти зазвичай розподіляєш побутові обов’язки?', 'Який у тебе режим дня?', 'Що для тебе найважливіше у співжитті?']
const suggestionsLabels = ['Побутові обов’язки', 'Режим дня', 'Важливі домовленості']

export function ChatsPage({ state }: { state: DemoState }) {
  const [tab, setTab] = useState<typeof tabs[number]['value']>('all')
  const groups = state.groups.filter((item) => item.members.includes(me))
  const people = state.matches.map(studentById).filter((item): item is Student => Boolean(item && !state.blocked.includes(item.id)))
  const items = [
    ...people.map((student) => ({ key: personalKey(student.id), href: `#chat/person/${student.id}`, name: student.name, avatar: <Avatar profile={student} />, type: 'person' })),
    ...groups.map((group) => ({ key: groupKey(group.id), href: `#chat/group/${group.id}`, name: group.name, avatar: <GroupAvatars group={group} profile={state.profile} />, type: 'group' })),
  ].filter(({ type }) => tab === 'all' || type === tab).sort((a, b) => Number(state.unread.includes(b.key)) - Number(state.unread.includes(a.key)))

  return <main className="screen detail-page stack">
    <Wordmark />
    <h1 className="page-title">Чати</h1>
    <Segments label="Тип чату" items={tabs} value={tab} onChange={setTab} />
    <div className="stack">
      {items.map(({ key, href, name, avatar, type }) => <a className="panel chat-row" href={href} key={key}>
        {avatar}<div className="chat-row__summary"><h2>{name}</h2>
          <p>{state.messages[key]?.filter(({ author }) => !state.blocked.includes(author)).at(-1)?.text ?? (type === 'group' ? 'Груповий чат' : 'Двері відчинено')}</p></div>
        {state.unread.includes(key) && <span className="unread" aria-label="Непрочитане повідомлення" />}
      </a>)}
      {!items.length && <p className="empty-state">Тут з’являться чати після взаємного стуку або вступу до групи.</p>}
    </div>
  </main>
}

export default function ChatPage({ state, student, group, threadKey, onSend, onRead }: {
  state: DemoState; student?: Student; group?: Group; threadKey: string;
  onSend: (message: string) => void; onRead: (key: string) => void
}) {
  const [draft, setDraft] = useState('')
  const composer = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const messages = (state.messages[threadKey] ?? []).filter(({ author }) => !state.blocked.includes(author))
  const unread = state.unread.includes(threadKey)
  const fit = student && getCompatibility(state.profile, student)

  useEffect(() => {
    if (unread) onRead(threadKey)
  }, [unread, threadKey, onRead])

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [messages.length])

  function send() {
    if (!draft.trim()) return
    onSend(draft.trim())
    setDraft('')
    composer.current?.focus()
  }

  return <main className="chat">
    <header className="chat__header">
      <BackLink href="#chat" />
      {student && <Avatar profile={student} />}
      {group && <GroupAvatars group={group} profile={state.profile} />}
      <div className="chat__identity"><h1>{student?.name ?? group?.name}</h1>
        {fit ? <Score fit={fit} /> : <p>Учасників: {group?.members.length}</p>}
      </div>
      {student && <a className="chat__profile" href={`#student/${student.id}/chat`}>Профіль</a>}
      {group && <a className="chat__profile" href={`#groups/${group.id}`}>Учасники</a>}
    </header>
    <div className="chat__thread" role="log" aria-label="Історія повідомлень" tabIndex={0} ref={log}>
      <div className="match-notice"><DoorMark /><div>
        <strong>{student ? 'Двері відчинено' : 'Групові двері відчинено'}</strong>
        <p>{student ? 'Ви постукали одне одному. Час познайомитися!' : 'Обговорюйте звички й домовленості з учасниками групи.'}</p>
      </div></div>
      {messages.map((message) => <MessageBubble key={message.id} message={message} group={Boolean(group)} profile={state.profile} />)}
    </div>
    <div className="chat__suggestions" aria-label="Питання для знайомства">
      {suggestionsLabels.map((label, index) => <button type="button" className="chip" key={label}
        onClick={() => { setDraft(suggestions[index]); composer.current?.focus() }}>{label}</button>)}
    </div>
    <form className="chat__composer" onSubmit={(event) => { event.preventDefault(); send() }}>
      <input ref={composer} value={draft} maxLength={500} aria-label="Повідомлення" placeholder="Напиши повідомлення"
        onChange={(event) => setDraft(event.target.value)} />
      <button className="icon-button button--primary" type="submit" aria-label="Надіслати" disabled={!draft.trim()}><Icon name="send" /></button>
    </form>
  </main>
}
