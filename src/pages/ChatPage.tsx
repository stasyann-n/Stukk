import { useEffect, useMemo, useState } from 'react'
import ChatThread from '../components/ChatThread'
import { Segments } from '../components/Controls'
import { GroupAvatars } from '../components/GroupCard'
import { Wordmark } from '../components/Navigation'
import { Avatar } from '../components/Student'
import { groupKey, me, personalKey, studentById } from '../data/demo'
import type { DemoState, Group, Message, Student } from '../types/demo'
import DirectChats from './DirectChats'

const tabs = [{ value: 'all', label: 'Усі' }, { value: 'person', label: 'Особисті' }, { value: 'group', label: 'Групові' }] as const
const emptyMessages: readonly Message[] = []

export function ChatsPage({ state, userId }: { state: DemoState; userId?: string }) {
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
      {userId && tab !== 'group' && <DirectChats userId={userId} />}
      {items.map(({ key, href, name, avatar, type }) => <a className={`panel chat-row${type === 'group' ? ' chat-row--group' : ''}`} href={href} key={key}>
        {avatar}<div className="chat-row__summary"><h2>{name}{userId && ' · демо'}</h2>
          <p>{state.messages[key]?.filter(({ author }) => !state.blocked.includes(author)).at(-1)?.text ?? (type === 'group' ? 'Груповий чат' : 'Двері відчинено')}</p></div>
        {state.unread.includes(key) && <span className="unread" aria-label="Непрочитане повідомлення" />}
      </a>)}
      {!items.length && (!userId || tab === 'group') && <p className="empty-state">Тут з’являться чати після взаємного стуку або вступу до групи.</p>}
    </div>
  </main>
}

export default function ChatPage({ state, student, group, threadKey, onSend, onRead }: {
  state: DemoState; student?: Student; group?: Group; threadKey: string;
  onSend: (message: string) => void; onRead: (key: string) => void
}) {
  const history = state.messages[threadKey] ?? emptyMessages
  const messages = useMemo(() => history.filter(({ author }) => !state.blocked.includes(author)), [history, state.blocked])
  const unread = state.unread.includes(threadKey)

  useEffect(() => {
    if (unread) onRead(threadKey)
  }, [unread, threadKey, onRead])

  return <ChatThread profile={state.profile} messages={messages} student={student} group={group} onSend={onSend} />
}
