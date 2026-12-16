import { useEffect, useState, type ReactNode } from 'react'
import Icon from './Icon'
import { DoorMark } from './Illustrations'
import { useCardSwipe } from './useCardSwipe'
import '../styles/swipe-deck.css'

type DeckProps = {
  cardId: string
  name: string
  href?: string
  children: ReactNode
  next?: ReactNode
  incoming?: boolean
  sending?: boolean
  restored?: boolean
  bookmark?: { saved: boolean; onSave: () => void }
  onSkip: () => void
  onUndo?: () => void
  onKnock: () => void | Promise<boolean>
}

const hintKey = 'stuk:swipe-hint:v1'

export function SwipeHints() {
  const [open, setOpen] = useState(() => {
    try { return !localStorage.getItem(hintKey) } catch { return true }
  })

  useEffect(() => {
    if (!open) return
    try { localStorage.setItem(hintKey, 'seen') } catch { /* Storage is optional. */ }
    const timer = window.setTimeout(() => setOpen(false), 8000)
    return () => window.clearTimeout(timer)
  }, [open])

  return <button type="button" className="swipe-hints" aria-expanded={open}
    onClick={() => setOpen(!open)} title={open ? 'Сховати підказку' : 'Показати підказку'}>
    {open ? <span>Ліворуч — пропустити. <span>Праворуч — постукати</span></span> : 'Як гортати?'}
  </button>
}

const undoLabel = 'Повернути пропущеного'

export function SwipeEmpty({ onUndo, onReset, children }: {
  onUndo?: () => void; onReset: () => void; children?: ReactNode
}) {
  return <section className="swipe-empty">
    <DoorMark />
    <h2>Усі доступні анкети переглянуто</h2>
    {onUndo && <>
      <button className="button button--primary" type="button" onClick={onUndo}><Icon name="undo" />{undoLabel}</button>
      <button className="button button--secondary" type="button" onClick={onReset}>Переглянути пропущених знову</button>
    </>}
    {children}
  </section>
}

export default function SwipeDeck(props: DeckProps) {
  const { name, cardId, href, children, next, incoming, sending, bookmark, onUndo, restored } = props
  const { deckRef, frontRef, busy, choose, gestures, suppressClick } = useCardSwipe(props)
  const knockLabel = incoming ? 'Постукати у відповідь' : 'Постукати'

  return <div className="swipe-deck" ref={deckRef} aria-busy={busy}>
    <div className="doors__stage" aria-live="polite">
      <div className="doors__side doors__side--left" aria-hidden="true"><Icon name="back" /></div>
      <div className="doors__side doors__side--right" aria-hidden="true"><Icon name="back" /></div>
      <div className="swipe-stack" key={cardId} data-restored={restored}>
        {next && <div className="candidate swipe-next" inert aria-hidden="true">{next}</div>}
        <article className="candidate swipe-front" ref={frontRef} aria-label={name}>
          {href ? <a {...gestures} className="swipe-face" href={href} aria-label={`Детальніше про ${name}`}
            onClick={(event) => { if (busy || (suppressClick.current && event.detail !== 0)) event.preventDefault() }}>
            {children}
          </a> : <div {...gestures} className="swipe-face">{children}</div>}
          <span className="swipe-stamp swipe-stamp--skip" aria-hidden="true"><Icon name="close" />ПРОПУСТИТИ</span>
          <span className="swipe-stamp swipe-stamp--knock" aria-hidden="true"><Icon name="knock" />ПОСТУКАТИ</span>
        </article>
      </div>
      {sending && <span className="swipe-sending" role="status">Надсилаємо стук…</span>}
    </div>
    <div className="doors__actions" role="group" aria-label="Дії з анкетою">
      <button type="button" className="icon-button swipe-undo" disabled={busy || !onUndo}
        title={undoLabel} aria-label={undoLabel} onClick={onUndo}><Icon name="undo" /></button>
      <button type="button" aria-disabled={busy} className="icon-button swipe-skip" aria-label="Пропустити"
        title="Пропустити (←)" aria-keyshortcuts="ArrowLeft"
        onClick={(event) => { if (event.detail < 2) void choose('skip') }}>
        <Icon name="close" />
      </button>
      <button type="button" aria-disabled={busy} className="button button--primary swipe-knock"
        title={knockLabel + ' (→)'} aria-keyshortcuts="ArrowRight"
        onClick={(event) => { if (event.detail < 2) void choose('knock') }}>
        <Icon name="knock" />{sending ? 'Надсилаємо…' : knockLabel}
      </button>
      {bookmark && <button type="button" disabled={busy} className="icon-button bookmark" aria-label="Зберегти профіль"
        title={bookmark.saved ? 'Прибрати зі збережених' : 'Зберегти профіль'}
        aria-pressed={bookmark.saved} onClick={bookmark.onSave}><Icon name="bookmark" /></button>}
    </div>
  </div>
}
