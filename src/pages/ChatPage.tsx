import { useEffect, useRef, useState } from 'react'
import { DoorMark, FloorPlan } from '../components/Illustrations'
import Icon from '../components/Icon'
import { BackLink, BottomNav } from '../components/Navigation'
import { apartments, housing, money, roomName } from '../data/demo'
import type { Candidate } from '../types/demo'

const replies = [
  { label: 'Запропонувати перегляд', text: 'Пропоную домовитися про перегляд квартири. Коли тобі зручно?' },
  { label: 'Обговорити побут', text: 'Давай обговоримо побутові звички й домовимося, як ділити обов’язки.' },
]

function ListingMessage({ onOpen }: { onOpen: () => void }) {
  const apartment = apartments[0]

  return (
    <a className="chat-listing" href="#apartments" onClick={onOpen}>
      <div className="chat-listing__image"><FloorPlan /></div>
      <div className="chat-listing__info">
        <strong>{roomName.title} · {apartment.metroMinutes} хв до метро</strong>
        <div>
          <span>{money(apartment.rent)} / міс</span>
          <strong>{money(apartment.rent / housing.rentShares)} з особи</strong>
        </div>
      </div>
    </a>
  )
}

export function EmptyChatsPage() {
  return (
    <>
      <main className="screen empty-chat">
        <h1>Чати</h1>
        <p>Коли хтось постукає у відповідь, тут відкриється чат.</p>
        <a className="button button--primary" href="#doors">До дверей</a>
      </main>
      <BottomNav active="chat" />
    </>
  )
}

export default function ChatPage({
  candidate, score, messages, onSend, onOpenListing,
}: {
  candidate: Candidate
  score: number
  messages: string[]
  onSend: (message: string) => void
  onOpenListing: () => void
}) {
  const [draft, setDraft] = useState('')
  const composer = useRef<HTMLInputElement>(null)
  const thread = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (messages.length && thread.current) {
      thread.current.scrollTop = thread.current.scrollHeight
    }
  }, [messages.length])

  function send() {
    const message = draft.trim()
    if (!message) return
    onSend(message)
    setDraft('')
    composer.current?.focus()
  }

  function suggest(text: string) {
    setDraft(text)
    composer.current?.focus()
  }

  return (
    <main className="chat">
      <header className="chat__header">
        <BackLink href="#doors" />
        <div className="chat__avatar" aria-hidden="true">{candidate.name[0]}</div>
        <div className="chat__identity">
          <h1>{candidate.name}</h1>
          <p>Збіг {score}% · {candidate.subject}</p>
        </div>
        <a className="chat__profile" href={`#profile/${candidate.id}/chat`}>Профіль</a>
      </header>

      <div className="chat__thread" role="log" aria-label="Повідомлення" ref={thread} tabIndex={0}>
        <div className="match-notice">
          <DoorMark />
          <div>
            <strong>Двері відчинено</strong>
            <p>Обоє шукаєте {roomName.object} біля метро {housing.moveIn}</p>
          </div>
        </div>

        <p className="message">Привіт! Бачу, у нас майже однакові звички.</p>
        <p className="message message--mine">Привіт! Так, і бюджет схожий. Ти вже дивилась квартири?</p>
        <p className="message">Так, одну знайшла. Дивись:</p>
        <ListingMessage onOpen={onOpenListing} />
        <p className="message message--mine">Виглядає добре. Можемо піти на перегляд у суботу?</p>
        {messages.map((message, index) => <p className="message message--mine" key={index}>{message}</p>)}
      </div>

      <div className="chat__suggestions" aria-label="Швидкі відповіді">
        {replies.map(({ label, text }) => (
          <button type="button" className="chip" key={label} onClick={() => suggest(text)}>
            {label}
          </button>
        ))}
      </div>
      <form className="chat__composer" onSubmit={(event) => {
        event.preventDefault()
        send()
      }}>
        <input
          ref={composer}
          type="text"
          value={draft}
          maxLength={500}
          aria-label="Повідомлення"
          placeholder="Напиши повідомлення"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button className="icon-button button--primary" type="submit" aria-label="Надіслати" aria-disabled={!draft.trim()}>
          <Icon name="send" />
        </button>
      </form>
    </main>
  )
}
