import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { getCompatibility } from '../data/compatibility'
import type { ApiResult } from '../types/api'
import type { ChatMessage } from '../types/chat'
import type { Group, Message, Student, StudentProfile } from '../types/demo'
import Conversation from './Conversation'
import { GroupAvatars } from './GroupCard'
import { DoorMark } from './Illustrations'
import Icon from './Icon'
import { BackLink } from './Navigation'
import { Avatar, Score } from './Student'

const suggestions = ['Як ти зазвичай розподіляєш побутові обов’язки?', 'Який у тебе режим дня?', 'Що для тебе найважливіше у співжитті?']
const suggestionsLabels = ['Побутові обов’язки', 'Режим дня', 'Важливі домовленості']
const bottomThreshold = 48

export default function ChatThread({ profile, messages, student, group, directName, notice, onSend }: {
  profile: StudentProfile
  messages: readonly Message[]
  student?: Student
  group?: Group
  directName?: string
  notice?: ReactNode
  onSend: (text: string) => void | Promise<ApiResult<ChatMessage>>
}) {
  const fit = student && getCompatibility(profile, student)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [draft, setDraft] = useState('')
  const chat = useRef<HTMLElement>(null)
  const composer = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const stayAtBottom = useRef(true)

  useLayoutEffect(() => {
    const thread = log.current
    if (thread && stayAtBottom.current) thread.scrollTop = thread.scrollHeight
  }, [messages])

  useEffect(() => {
    const thread = log.current
    if (!thread || !window.ResizeObserver) return
    const observer = new ResizeObserver(() => {
      if (stayAtBottom.current) thread.scrollTop = thread.scrollHeight
    })
    observer.observe(thread)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const viewport = window.visualViewport
    const element = chat.current
    if (!viewport || !element) return
    const resize = () => {
      if (viewport.scale === 1) element.style.setProperty('--chat-height', `${viewport.height}px`)
      else element.style.removeProperty('--chat-height')
    }
    resize()
    viewport.addEventListener('resize', resize)
    return () => viewport.removeEventListener('resize', resize)
  }, [])

  function onScroll(event: UIEvent<HTMLDivElement>) {
    const thread = event.currentTarget
    stayAtBottom.current = thread.scrollHeight - thread.scrollTop - thread.clientHeight <= bottomThreshold
  }

  async function send() {
    if (sending || !draft.trim()) return
    const request = onSend(draft.trim())
    if (request) {
      setSending(true)
      setSendError('')
      const result = await request
      setSending(false)
      if (!result.ok) {
        setSendError(result.error.message)
        return
      }
    }
    setDraft((current) => current === draft ? '' : current)
  }

  return <main className="chat" ref={chat}>
    <header className="chat__header">
      <BackLink href="#chat" />
      {directName && <DirectAvatar />}
      {student && <Avatar profile={student} />}
      {group && <GroupAvatars group={group} profile={profile} compact />}
      <div className="chat__identity"><h1>{directName ?? student?.name ?? group?.name}</h1>
        {fit && <Score fit={fit} />}
        {group && <p>Учасників: {group.members.length}</p>}
      </div>
      {student && <a className="chat__profile" href={`#student/${student.id}/chat`}>Профіль</a>}
      {group && <a className="chat__profile" href={`#groups/${group.id}`}>Учасники</a>}
    </header>
    {notice && <div className="chat-notice">{notice}</div>}
    <div className="chat__thread" role="log" aria-label="Історія повідомлень" tabIndex={0} ref={log} onScroll={onScroll}>
      {student && <div className="match-notice"><DoorMark /><div>
        <strong>Двері відчинено</strong>
        <p>Ви постукали одне одному. Час познайомитися!</p>
      </div></div>}
      <Conversation messages={messages} group={group} profile={profile} />
      {!notice && !messages.length && <p className="chat__empty muted">У цьому чаті ще немає повідомлень.</p>}
    </div>
    {(student || directName) && <div className="chat__suggestions" aria-label="Питання для знайомства">
      {suggestionsLabels.map((label, index) => <button type="button" className="chip" key={label}
        onClick={() => { setDraft(suggestions[index]); composer.current?.focus({ preventScroll: true }) }}>{label}</button>)}
    </div>}
    {sendError && <p className="chat-send-error conflict" role="alert">{sendError}</p>}
    <form className="chat__composer" onSubmit={(event) => {
      event.preventDefault()
      composer.current?.focus({ preventScroll: true })
      void send()
    }}>
      <textarea ref={composer} value={draft} rows={1} maxLength={500} enterKeyHint="send" aria-label="Повідомлення"
        placeholder="Напиши повідомлення" onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }} />
      <button className="icon-button button--primary" type="submit" aria-label="Надіслати" aria-busy={sending} disabled={sending || !draft.trim()}><Icon name="send" /></button>
    </form>
  </main>
}

export function DirectAvatar() {
  return <span className="direct-avatar" aria-hidden="true"><Icon name="person" /></span>
}
