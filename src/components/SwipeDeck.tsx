import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import Icon from './Icon'
import '../styles/swipe-deck.css'

type Choice = 'skip' | 'knock'
type Sample = { clientX: number; clientY: number; timeStamp: number }
type Drag = {
  id: number
  start: Sample
  recent: Sample[]
  threshold: number
  axis?: 'x' | 'y'
}

function sample({ clientX, clientY, timeStamp }: Sample) {
  return { clientX, clientY, timeStamp }
}

function track(drag: Drag, event: Sample) {
  const x = event.clientX - drag.start.clientX
  const y = event.clientY - drag.start.clientY
  const horizontal = Math.abs(x) > Math.abs(y) * 1.25
  if (!drag.axis && Math.hypot(x, y) >= 8) drag.axis = horizontal ? 'x' : 'y'

  // A flick needs recent motion in the release direction. Pausing or reversing cancels its momentum.
  const recent = drag.recent.filter((point) => event.timeStamp - point.timeStamp <= 90)
  const first = recent[0] ?? event
  const speed = (event.clientX - first.clientX) / Math.max(16, event.timeStamp - first.timeStamp)
  drag.recent = [...recent, sample(event)]
  const progress = Math.min(1, Math.abs(x) / drag.threshold)
  const flick = progress >= 0.55 && Math.sign(x) * speed >= 0.65
  return { x, y, progress, accept: drag.axis === 'x' && horizontal && (progress === 1 || flick) }
}

type DeckProps = {
  name: string
  href?: string
  children: ReactNode
  next?: ReactNode
  incoming?: boolean
  sending?: boolean
  bookmark?: { saved: boolean; onSave: () => void }
  onSkip: () => void
  onKnock: () => void | Promise<boolean>
}

function reset(deck: HTMLElement) {
  delete deck.dataset.motion
  delete deck.dataset.choice
  for (const key of ['--pull', '--offset-x', '--offset-y', '--tilt']) deck.style.removeProperty(key)
}

export function SwipeHints() {
  return <div className="swipe-hints">
    <span>← Пропустити</span>
    <span>Постукати →</span>
  </div>
}

export default function SwipeDeck({ name, href, children, next, incoming, sending, bookmark, onSkip, onKnock }: DeckProps) {
  const deckRef = useRef<HTMLDivElement>(null)
  const front = useRef<HTMLElement>(null)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)
  const [leaving, setLeaving] = useState(false)

  function cancel() {
    if (!drag.current) return
    drag.current = null
    suppressClick.current = true
    if (deckRef.current) reset(deckRef.current)
  }

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') cancel()
    }
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', escape)
    }
  }, [])

  async function choose(choice: Choice) {
    const deck = deckRef.current
    const card = front.current
    if (!deck || !card || deck.dataset.motion === 'exit' || drag.current || sending) return
    deck.dataset.choice = choice
    deck.dataset.motion = 'exit'
    deck.style.setProperty('--pull', '1')
    setLeaving(true)
    // Wait for the actual slide, including the case where reduced motion removes it.
    await Promise.allSettled(card.getAnimations().map((animation) => animation.finished))
    if (deckRef.current !== deck) return
    if (choice === 'skip') onSkip()
    else if (await onKnock() === false && deckRef.current === deck) {
      reset(deck)
      setLeaving(false)
    }
  }

  function start(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary) return cancel()
    if (leaving || sending || event.button !== 0 || drag.current) return
    const start = sample(event)
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId, start, recent: [start],
      threshold: Math.max(68, Math.min(112, event.currentTarget.offsetWidth * 0.3)),
    }
    suppressClick.current = false
  }

  function move(event: PointerEvent<HTMLElement>) {
    const gesture = drag.current
    const deck = deckRef.current
    if (!deck || gesture?.id !== event.pointerId) return
    const { x, y, progress } = track(gesture, event)
    if (gesture.axis !== 'x') return
    // Keep pointer updates off the React render path, including the two avatar SVGs.
    deck.dataset.motion = 'drag'
    deck.dataset.choice = x < 0 ? 'skip' : 'knock'
    deck.style.setProperty('--offset-x', x + 'px')
    deck.style.setProperty('--offset-y', Math.max(-24, Math.min(y * 0.25, 24)) + 'px')
    deck.style.setProperty('--tilt', Math.max(-12, Math.min(x * 0.07, 12)) + 'deg')
    deck.style.setProperty('--pull', String(progress))
  }

  function end(event: PointerEvent<HTMLElement>) {
    const gesture = drag.current
    if (gesture?.id !== event.pointerId) return
    const { x, accept } = track(gesture, event)
    suppressClick.current = Boolean(gesture.axis)
    drag.current = null
    if (accept) void choose(x < 0 ? 'skip' : 'knock')
    else if (deckRef.current) reset(deckRef.current)
  }

  const gestures = {
    onPointerDown: start, onPointerMove: move, onPointerUp: end,
    onPointerCancel: cancel, onLostPointerCapture: cancel, draggable: false,
  }
  const knockLabel = incoming ? 'Постукати у відповідь' : 'Постукати'
  return <div className="swipe-deck" ref={deckRef} aria-busy={leaving}>
    <div className="doors__stage">
      <div className="doors__side doors__side--left" aria-hidden="true"><Icon name="back" /></div>
      <div className="doors__side doors__side--right" aria-hidden="true"><Icon name="back" /></div>
      <div className="swipe-stack">
        {next && <div className="candidate swipe-next" inert aria-hidden="true">{next}</div>}
        <article className="candidate swipe-front" ref={front} aria-label={name}>
          {href ? <a {...gestures} className="swipe-face" href={href} aria-label={`Профіль: ${name}`}
            onClick={(event) => { if (leaving || (suppressClick.current && event.detail !== 0)) event.preventDefault() }}>
            {children}
          </a> : <div {...gestures} className="swipe-face">{children}</div>}
          <span className="swipe-stamp swipe-stamp--skip" aria-hidden="true"><Icon name="close" />Пропустити</span>
          <span className="swipe-stamp swipe-stamp--knock" aria-hidden="true"><Icon name="knock" />Постукати</span>
        </article>
      </div>
    </div>
    <div className="doors__actions">
      <button type="button" disabled={leaving || sending} className="icon-button swipe-skip" aria-label="Пропустити" onClick={() => choose('skip')}>
        <Icon name="close" />
      </button>
      <button type="button" disabled={leaving || sending} className="button button--primary swipe-knock" onClick={() => choose('knock')}>
        <Icon name="knock" />{sending ? 'Надсилаємо…' : knockLabel}
      </button>
      {bookmark && <button type="button" disabled={leaving} className="icon-button bookmark" aria-label="Зберегти профіль"
        aria-pressed={bookmark.saved} onClick={bookmark.onSave}><Icon name="bookmark" /></button>}
    </div>
  </div>
}
