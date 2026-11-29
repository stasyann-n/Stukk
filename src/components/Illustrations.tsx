import type { CSSProperties } from 'react'
import type { Tone } from '../types/demo'

export function DoorMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 26" fill="none">
      <path d="M1 25V11a9 9 0 0 1 18 0v14Z" fill="currentColor" />
      <circle cx="14" cy="16" r="1.5" className="door-mark__handle" />
    </svg>
  )
}

export function EntryDoors() {
  return (
    <svg className="entry-doors" aria-hidden="true" viewBox="0 0 342 339">
      <path d="M0 337V150a50 50 0 0 1 100 0v187Z" fill="var(--lavender)" />
      <path d="M114 337V57a57 57 0 0 1 114 0v280Z" fill="var(--lime)" />
      <path d="M128 337V57a43 43 0 0 1 86 0v280Z" fill="var(--door-shadow)" />
      <path d="M242 337V190a50 50 0 0 1 100 0v147Z" fill="var(--coral)" />
      <circle cx="83.5" cy="232.5" r="4.5" fill="var(--bg)" />
      <circle cx="258.5" cy="256.5" r="4.5" fill="var(--bg)" />
      <circle cx="171" cy="240" r="24" fill="var(--coral)" />
      <path d="M134 337c0-38 12-67 37-67s37 29 37 67Z" fill="var(--coral)" />
      <path d="M0 337.5h342" stroke="var(--line)" strokeWidth="3" />
    </svg>
  )
}

export const avatarFrame = 'M8 156V70a64 64 0 0 1 128 0v86Z'
export const compactAvatarViewBox = '7 5 130 152'

export function CandidateDoor({ tone, accent, small = false }: { tone: Tone; accent?: string; small?: boolean }) {
  const viewBox = small ? compactAvatarViewBox : '0 0 300 245'
  const style = accent ? { '--art': accent, '--figure': `color-mix(in srgb, ${accent}, var(--bg) 55%)` } as CSSProperties : undefined

  return (
    <svg className={`candidate-door tone-${tone}`} aria-hidden="true" viewBox={viewBox} style={style}>
      {small ? (
        <>
          <path d={avatarFrame} className="candidate-door__door" />
          <circle cx="72" cy="76" r="25" className="candidate-door__figure" />
          <path d="M25 156a47 47 0 0 1 94 0Z" className="candidate-door__figure" />
        </>
      ) : (
        <>
          <path d="M0 290V150a150 150 0 0 1 300 0v140Z" className="candidate-door__door" />
          <circle cx="150" cy="138" r="50" className="candidate-door__figure" />
          <path d="M44 290a106 94 0 0 1 212 0Z" className="candidate-door__figure" />
        </>
      )}
    </svg>
  )
}
