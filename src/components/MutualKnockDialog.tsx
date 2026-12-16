import { useId, useLayoutEffect, useRef, useState } from 'react'
import { matchDetails, type MutualKnock } from '../data/mutual-knock'
import type { StudentProfile } from '../types/demo'
import AvatarPreview from './AvatarPreview'
import DirectAvatar from './DirectAvatar'
import { DoorMark } from './Illustrations'
import Icon from './Icon'
import '../styles/mutual-knock.css'

function KnockDoor() {
  return <span className="knock-door" aria-hidden="true">
    <span className="knock-door__light" />
    <span className="knock-door__leaf" />
    <svg className="knock-door__waves" viewBox="0 0 300 88" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
      <path d="M60 29Q45 44 60 59M240 29Q255 44 240 59" />
      <path d="M43 16Q16 44 43 72M257 16Q284 44 257 72" />
    </svg>
  </span>
}

function KnockMark() {
  return <span className="mutual__mark" aria-hidden="true">
    <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <path d="M7 9a17 17 0 0 0 0 22M33 9a17 17 0 0 1 0 22M11 14a10 10 0 0 0 0 12M29 14a10 10 0 0 1 0 12" />
      <path fill="currentColor" stroke="none" fillRule="evenodd" d="M14 28V18a6 6 0 0 1 12 0v10ZM21 22a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0" />
    </svg>
  </span>
}

function restoreSearchFocus(match: MutualKnock) {
  const doors = document.querySelector('.doors')
  if (!doors || document.activeElement !== document.body) return
  const row = match.kind === 'demo' ? `a[href^="#student/${match.student.id}/"]` : `a[href="#chat/direct/${match.conversationId}"]`
  const target = doors.querySelector<HTMLElement>('.swipe-knock, .swipe-empty .button')
    ?? doors.querySelector<HTMLElement>(row)
    ?? doors.querySelector<HTMLElement>('.chip[aria-pressed="true"], a[href="#doors/requests"]')
  target?.focus()
}

type Props = {
  profile: StudentProfile
  match: MutualKnock
  onWrite: (chat: string) => void
  onContinue: () => void
}

export default function MutualKnockDialog({ profile, match, onWrite, onContinue }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const intro = useRef<HTMLButtonElement>(null)
  const write = useRef<HTMLButtonElement>(null)
  const title = useId()
  const description = useId()
  const [opening, setOpening] = useState(true)
  const { name, chat, fit, traits } = matchDetails(profile, match)

  useLayoutEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    // The intro has one CSS timeline. Reduced motion removes it altogether.
    const animation = intro.current?.getAnimations()[0]
    let active = true
    const finish = () => { if (active) setOpening(false) }
    if (animation) void animation.finished.then(finish, finish)
    else finish()
    return () => {
      active = false
      modal.close()
      // The opener may have left the deck. Wait for React to remove the focused dialog.
      queueMicrotask(() => restoreSearchFocus(match))
    }
  }, [match])

  useLayoutEffect(() => {
    if (!opening && !dialog.current?.contains(document.activeElement)) write.current?.focus({ preventScroll: true })
  }, [opening])

  return <dialog ref={dialog} className="mutual" data-opening={opening} aria-labelledby={title} aria-describedby={description}
    onCancel={(event) => { event.preventDefault(); onContinue() }}>
    {opening && <button type="button" ref={intro} className="mutual__intro" onClick={() => setOpening(false)}>
      <KnockDoor />
      <span className="mutual__skip">Пропустити анімацію</span>
    </button>}
    <div className="mutual__panel">
      <div className="mutual__brand" aria-hidden="true"><DoorMark />стук</div>
      <button type="button" className="icon-button mutual__close" aria-label="Закрити" onClick={onContinue}>
        <Icon name="close" />
      </button>
      <div className="mutual__content" inert={opening}>
        <div className="mutual__pair">
          <div className="mutual__person"><AvatarPreview profile={profile} /><strong>{profile.name || 'Ти'}</strong></div>
          <div className="mutual__person">
            {match.kind === 'demo' ? <AvatarPreview profile={match.student} /> : <DirectAvatar avatar={match.student.avatar} />}
            <strong>{name}</strong>
          </div>
          <KnockMark />
        </div>
        <div className="mutual__copy">
          <h2 id={title}>Взаємний стук<span>!</span></h2>
          <p id={description}>Ви обоє зацікавлені у спільному проживанні. Час познайомитися!</p>
          {fit && fit.score !== null && <p className="mutual__fit">
            <strong>{fit.score}% сумісності</strong>{fit.partial && ' · попередньо'}
          </p>}
          {fit?.blocking && <p className="mutual__conflict">Є принципова розбіжність</p>}
          {traits.length > 0 && <ul className="mutual__traits" aria-label="Що у вас спільного">
            {traits.map((trait) => <li key={trait}><Icon name="check" />{trait}</li>)}
          </ul>}
        </div>
        <div className="mutual__actions">
          <button ref={write} className="button button--primary" type="button" onClick={() => onWrite(chat)}>
            <Icon name="chat" />Написати
          </button>
          <button className="button button--secondary" type="button" onClick={onContinue}>Продовжити пошук</button>
        </div>
      </div>
    </div>
  </dialog>
}
