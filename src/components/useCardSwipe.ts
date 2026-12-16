import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { beginSwipe, measureSwipe } from './swipeGesture'

type Choice = 'skip' | 'knock'
type SwipeActions = {
  cardId: string
  sending?: boolean
  onSkip: () => void
  onKnock: () => void | Promise<boolean>
}

function reset(deck: HTMLElement) {
  delete deck.dataset.motion
  delete deck.dataset.choice
  for (const key of ['--pull', '--offset-x', '--offset-y', '--tilt']) deck.style.removeProperty(key)
}

function isDeckShortcut(event: KeyboardEvent, deck: HTMLElement) {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false
  if (document.hidden || document.querySelector('dialog[open]')) return false
  const target = document.activeElement
  if (target !== document.body && !deck.contains(target)) return false
  if (target?.closest('input, textarea, select, [contenteditable], [role="textbox"]')) return false
  const bounds = deck.getBoundingClientRect()
  return bounds.bottom > 0 && bounds.top < window.innerHeight
}

export function useCardSwipe({ cardId, sending, onSkip, onKnock }: SwipeActions) {
  const deckRef = useRef<HTMLDivElement>(null)
  const frontRef = useRef<HTMLElement>(null)
  const gesture = useRef<ReturnType<typeof beginSwipe> | null>(null)
  const suppressClick = useRef(false)
  const [leaving, setLeaving] = useState(false)
  const busy = leaving || Boolean(sending)

  useLayoutEffect(() => {
    gesture.current = null
    suppressClick.current = false
    setLeaving(false)
    if (deckRef.current) reset(deckRef.current)
  }, [cardId])

  function cancel() {
    if (!gesture.current) return
    gesture.current = null
    suppressClick.current = true
    if (deckRef.current) reset(deckRef.current)
  }

  async function choose(choice: Choice) {
    const deck = deckRef.current
    const card = frontRef.current
    if (!deck || !card || deck.dataset.motion === 'exit' || gesture.current || busy) return
    // Lock before React renders, so a key press and a pointer release cannot commit twice.
    deck.dataset.choice = choice
    deck.dataset.motion = 'exit'
    deck.style.setProperty('--pull', '1')
    setLeaving(true)
    await Promise.allSettled(card.getAnimations().map((animation) => animation.finished))
    // A refresh, route change or account switch may have replaced this exact card.
    if (frontRef.current !== card) return
    if (choice === 'skip') onSkip()
    else if (await onKnock() === false && frontRef.current === card) {
      reset(deck)
      setLeaving(false)
    }
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') return cancel()
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    if (!deckRef.current || !isDeckShortcut(event, deckRef.current)) return
    event.preventDefault()
    void choose(event.key === 'ArrowLeft' ? 'skip' : 'knock')
  })

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => onKey(event)
    window.addEventListener('keydown', keydown)
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [])

  function start(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary) return cancel()
    if (busy || event.button !== 0 || gesture.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = beginSwipe(event, event.currentTarget.offsetWidth)
    suppressClick.current = false
  }

  function move(event: PointerEvent<HTMLElement>) {
    const drag = gesture.current
    const deck = deckRef.current
    if (!deck || drag?.id !== event.pointerId) return
    const { x, y, angle, progress, choice } = measureSwipe(drag, event)
    if (drag.axis !== 'x') return
    // No layout reads or React state updates on the hot path.
    if (deck.dataset.motion !== 'drag') deck.dataset.motion = 'drag'
    if (deck.dataset.choice !== choice) deck.dataset.choice = choice
    deck.style.setProperty('--offset-x', x + 'px')
    deck.style.setProperty('--offset-y', y + 'px')
    deck.style.setProperty('--tilt', angle + 'deg')
    deck.style.setProperty('--pull', String(progress))
  }

  function end(event: PointerEvent<HTMLElement>) {
    const drag = gesture.current
    if (drag?.id !== event.pointerId) return
    const { choice, accept } = measureSwipe(drag, event)
    suppressClick.current = Boolean(drag.axis)
    gesture.current = null
    if (accept) void choose(choice)
    else if (deckRef.current) reset(deckRef.current)
  }

  function interrupted(event: PointerEvent<HTMLElement>) {
    if (gesture.current?.id === event.pointerId) cancel()
  }

  return {
    deckRef, frontRef, busy, choose, suppressClick,
    gestures: {
      onPointerDown: start, onPointerMove: move, onPointerUp: end,
      onPointerCancel: interrupted, onLostPointerCapture: interrupted, draggable: false,
    },
  }
}
