import { useMemo, type CSSProperties } from 'react'
import AvatarPreview from './AvatarPreview'
import DirectAvatar from './DirectAvatar'
import type { DirectIdentity } from '../types/knocks'
import { me, personName, studentById } from '../data/demo'
import { groupColors, memberAccent } from '../data/groupColors'
import { formatMessageTime, groupMessages } from '../data/messages'
import type { Group, Message, StudentProfile } from '../types/demo'

function MessageBubble({ message }: { message: Message }) {
  return <div className="message">
    <p>{message.text}</p>
    {message.createdAt !== null && <time dateTime={new Date(message.createdAt).toISOString()}>
      {formatMessageTime(message.createdAt)}
    </time>}
  </div>
}

function MessageRun({ messages, author, group, profile, peer }: {
  peer?: DirectIdentity
  messages: readonly Message[]; author: string; group?: Group; profile: StudentProfile
}) {
  const own = author === me
  const name = own ? 'Твої повідомлення' : peer?.name ?? personName(author, profile)
  const person = own ? profile : studentById(author)
  const accent = group && memberAccent(group, author)
  const tint = accent ? { '--message-accent': groupColors[accent].hex } as CSSProperties : undefined

  return <article aria-label={name} className={`message-run${own ? ' message-run--mine' : ''}${group ? ' message-run--group' : ''}`} style={tint}>
    {person && <AvatarPreview profile={person} accent={accent} />}
    {!own && peer && <DirectAvatar avatar={peer.avatar} />}
    <div className="message-run__content">
      {group && !own && <strong className="message__author">{name}</strong>}
      <div className="message-run__bubbles">
        {messages.map((message) => <MessageBubble key={message.id} message={message} />)}
      </div>
    </div>
  </article>
}

export default function Conversation({ messages, group, profile, peer }: {
  peer?: DirectIdentity
  messages: readonly Message[]; group?: Group; profile: StudentProfile
}) {
  const days = useMemo(() => groupMessages(messages), [messages])
  return days.map(({ date, label, runs }) => <div className="message-day" key={runs[0].messages[0].id}>
    <div className="message-day__divider">
      {date === null ? <span>{label}</span> : <time dateTime={new Date(date).toISOString()}>{label}</time>}
    </div>
    {runs.map(({ author, messages }) => <MessageRun key={messages[0].id} group={group}
      profile={profile} author={author} messages={messages} peer={peer} />)}
  </div>)
}
