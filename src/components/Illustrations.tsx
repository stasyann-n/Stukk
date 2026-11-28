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

export function CandidateDoor({ tone, small = false }: { tone: Tone; small?: boolean }) {
  const viewBox = small ? '0 0 150 190' : '0 0 300 290'

  return (
    <svg className={`candidate-door tone-${tone}`} aria-hidden="true" viewBox={viewBox}>
      {small ? (
        <>
          <path d="M0 190V75a75 75 0 0 1 150 0v115Z" className="candidate-door__door" />
          <circle cx="75" cy="94" r="30" className="candidate-door__figure" />
          <path d="M20 190a55 62 0 0 1 110 0Z" className="candidate-door__figure" />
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

export function FloorPlan({ alternate = false }: { alternate?: boolean }) {
  return (
    <svg className="floor-plan" aria-hidden="true" viewBox="0 0 184 76" fill="none">
      <rect x="2" y="2" width="180" height="72" rx="4" />
      {alternate ? <path d="M60 2v72m0-26h59v26m-11-47h12" /> : <path d="M75 2v72m0-36h36v36M65 19h10" />}
    </svg>
  )
}
