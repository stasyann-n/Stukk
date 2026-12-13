import { useMemo } from 'react'
import ChatThread, { DirectAvatar } from '../components/ChatThread'
import { BackLink } from '../components/Navigation'
import { me } from '../data/demo'
import { messageTimestamp } from '../data/messages'
import type { StudentProfile } from '../types/demo'
import { useDirectConversations, useDirectMessages } from '../useDirectChats'
import '../styles/direct-chats.css'

function Retry({ message, retry }: { message: string; retry: () => void }) {
  return <div className="direct-retry">
    <p role="alert" className="muted">{message}</p>
    <button type="button" className="chip" onClick={retry}>Спробувати ще раз</button>
  </div>
}

function DirectChatRow({ id, name }: { id: string; name: string }) {
  const { messages, loading, error, disconnected, retry } = useDirectMessages(id, true)
  const preview = messages.at(-1)?.text ?? (loading ? 'Завантажуємо…' : 'Повідомлень поки немає')
  return <div className="panel">
    <a className="chat-row" href={`#chat/direct/${id}`}>
      <DirectAvatar />
      <div className="chat-row__summary">
        <h2>{name}</h2>
        <p>{error && !messages.length ? 'Повідомлення недоступні' : preview}</p>
      </div>
    </a>
    {(error || disconnected) && <Retry message={error || 'Оновлення чату призупинено.'} retry={retry} />}
  </div>
}

type Thread = { id: string; profile: StudentProfile }

function DirectThread({ userId, thread, name }: { userId: string; thread: Thread; name: string }) {
  const { messages, loading, error, disconnected, retry, send } = useDirectMessages(thread.id)
  const history = useMemo(() => messages.map((message) => ({
    id: message.id,
    author: message.senderId === userId ? me : message.senderId,
    text: message.text,
    createdAt: messageTimestamp(Date.parse(message.createdAt)),
  })), [messages, userId])

  let notice
  if (error || disconnected) {
    notice = <Retry message={error || 'Оновлення чату призупинено.'} retry={retry} />
  } else if (loading) {
    notice = <p role="status" className="muted">Завантажуємо повідомлення…</p>
  }
  return <ChatThread profile={thread.profile} directName={name} messages={history} notice={notice} onSend={send} />
}

export default function DirectChats({ userId, thread }: { userId: string; thread?: Thread }) {
  const { chats, error, retry } = useDirectConversations(userId)
  // The API returns newest first and does not expose the other participant's profile.
  const rows = chats?.map(({ id }, index) => ({ id, name: `Співрозмовник ${chats.length - index}` }))
  const selected = thread && rows?.find(({ id }) => id === thread.id)
  if (thread && selected) {
    return <DirectThread key={selected.id} userId={userId} thread={thread} name={selected.name} />
  }

  let status
  if (error) status = <Retry message={error} retry={retry} />
  else if (!rows) status = <p role="status" className="muted">Завантажуємо чати…</p>
  else if (thread) status = <p className="empty-state">Ця розмова недоступна.</p>
  else if (!rows.length) status = <p className="empty-state">У твоєму акаунті ще немає особистих розмов.</p>

  if (thread) return <main className="screen detail-page stack"><BackLink href="#chat" />{status}</main>
  return <>
    {status}
    {rows?.map(({ id, name }) => <DirectChatRow key={id} id={id} name={name} />)}
  </>
}
