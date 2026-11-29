import { useId } from 'react'
import { avatarFrame, CandidateDoor, compactAvatarViewBox } from './Illustrations'
import { hairColors, toneColors, type CustomAvatar } from '../data/avatar'
import { groupColors, type GroupColor } from '../data/groupColors'
import type { StudentProfile } from '../types/demo'

const faces: Record<CustomAvatar['face'], string> = {
  round: 'M40 68c0-24 12-35 32-35s32 11 32 35v14a32 32 0 0 1-64 0Z',
  oval: 'M43 66c0-22 11-35 29-35s29 13 29 35v16c0 22-13 37-29 37S43 104 43 82Z',
  softSquare: 'M39 64c0-23 14-31 33-31s33 8 33 31v23c0 19-13 29-33 29S39 106 39 87Z',
}
const hairstyles: Record<CustomAvatar['hair'], string> = {
  wave: 'M37 66V54c0-22 15-33 35-33 5-7 14-6 23-1 12 6 18 18 16 31l-5 16-5-15c-2-7-8-11-14-14-10 13-22 18-38 18l-9 15Z',
  crop: 'M38 62v-9c0-20 15-30 34-30 16 0 27 5 34 17l3 22-8-10-5-10c-12 5-18 5-26 0-7 5-16 7-23 6l-7 17Z',
  bob: 'M35 74V57c0-23 15-36 37-36s37 13 37 36v17l-8-10c-1-14-13-21-25-27-5 15-20 19-32 23l-5 16Z',
  bun: 'M37 69V57c0-23 16-34 35-34 22 0 37 13 37 34v12l-7-7c-3-13-13-22-24-27-7 12-20 20-34 23l-4 13Z',
}

export function AvatarArt({ avatar, accent, compact = false }: { avatar: CustomAvatar; accent?: GroupColor; compact?: boolean }) {
  const mask = useId()
  const background = accent ? groupColors[accent].hex : toneColors[avatar.tone]
  const hair = hairColors[avatar.hairColor]
  const d = '#292137'
  const face = '#f9c1a2'

  return <svg aria-hidden="true" viewBox={compact ? compactAvatarViewBox : '0 0 144 160'} className="avatar-art">
    <defs><clipPath id={mask}><path d={avatarFrame} /></clipPath></defs>
    <g clipPath={`url(#${mask})`}>
      <path d={avatarFrame} fill={background} />
      {avatar.decoration === 'arch' && <path d="M21 156V73a51 51 0 0 1 102 0v83" fill="none" stroke="#332845" strokeWidth="2" opacity=".42" />}
      {avatar.decoration === 'stars' && <g fill="#382944" opacity=".76">
        <path d="m25 64 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
        <path d="m118 47 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" /><circle cx="120" cy="93" r="2" />
      </g>}
      {avatar.hair === 'bun' && <circle cx="73" cy="21" r="14" fill={hair} stroke={d} strokeWidth="1.5" />}
      {avatar.hair === 'bob' && <path d="M34 58a38 38 0 0 1 76 0v43c-10 7-22 8-38 8s-28-1-38-8Z" fill={hair} stroke={d} strokeWidth="1.5" />}
      <path d="M19 156c4-25 22-35 43-40l2-12h16l2 12c21 5 39 15 43 40Z" fill={avatar.clothing === 'shirt' ? '#eee5f8' : '#443660'} stroke={d} strokeWidth="2" />
      <path d="M63 112q9 7 18 0v8q-9 11-18 0Z" fill={face} stroke={d} strokeWidth="2" />
      {avatar.clothing === 'hoodie' && <path d="M45 124c7-9 11-10 18-9-1 6 7 10 9 12 2-2 10-6 9-12 7-1 11 0 18 9l-22 13v15h-5v-14Z"
        fill="#63527c" stroke={d} strokeWidth="1.6" />}
      {avatar.clothing === 'sweater' && <path d="M27 140q45 13 90 0v7q-45 13-90 0Z" fill={background} opacity=".9" />}
      {avatar.clothing === 'shirt' && <path d="m60 119 12 10-8 9-12-15m32-4-12 10 8 9 12-15m-20 7v26" fill="none" stroke={d} strokeWidth="2" />}
      <g fill={face} stroke={d} strokeWidth="2">
        <circle cx="40" cy="77" r="7" /><circle cx="104" cy="77" r="7" />
        <path d={faces[avatar.face]} />
      </g>
      <path d={hairstyles[avatar.hair]} fill={hair} stroke={d} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="58" cy="76" r="3.3" fill={d} />
      {avatar.expression === 'wink' ? <path d="M83 77q4-4 8 0" fill="none" stroke={d} strokeWidth="2.5" strokeLinecap="round" />
        : <circle cx="86" cy="76" r="3.3" fill={d} />}
      <path d={avatar.expression === 'calm' ? 'M68 95h8' : 'M66 93q6 8 12 0'} fill="none" stroke={d} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M54 88h5m26 0h5" fill="none" stroke="#d58076" strokeWidth="2.5" strokeLinecap="round" />
      {avatar.glasses !== 'none' && <g fill="none" stroke={d} strokeWidth="2.3">
        {avatar.glasses === 'round' ? <><circle cx="58" cy="77" r="10" /><circle cx="86" cy="77" r="10" /></> :
          <><rect x="47" y="68" width="22" height="17" rx="4" /><rect x="75" y="68" width="22" height="17" rx="4" /></>}
        <path d="M68 76h8m-36-2h7m50 0h7" />
      </g>}
      {avatar.accessory === 'earring' && <circle cx="104" cy="87" r="4" fill="#fff1a3" stroke={d} strokeWidth="1.5" />}
      {avatar.accessory === 'headphones' && <g fill="#7e69b3" stroke={d} strokeWidth="2">
        <path d="M35 76V59a37 37 0 0 1 74 0v17" fill="none" strokeWidth="5" />
        <rect x="30" y="68" width="11" height="23" rx="5" /><rect x="103" y="68" width="11" height="23" rx="5" />
      </g>}
      {avatar.accessory === 'pin' && <path d="m97 133 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#fff1a3" stroke={d} strokeWidth="1.5" />}
    </g>
    <path d={avatarFrame} fill="none" stroke={accent ? background : '#382e50'} strokeWidth="2" />
  </svg>
}

export default function AvatarPreview({ profile, accent, variant = 'compact' }: {
  profile: StudentProfile; accent?: GroupColor; variant?: 'compact' | 'portrait' | 'card'
}) {
  const tone = 'id' in profile ? profile.tone : 'lavender'
  const art = profile.avatar
    ? <AvatarArt avatar={profile.avatar} accent={accent} compact={variant === 'compact'} />
    : <CandidateDoor tone={tone} accent={accent && groupColors[accent].hex} small={variant !== 'card'} />

  if (variant === 'card') return profile.avatar ? <div className={`candidate__portrait tone-${profile.avatar.tone}`}>{art}</div> : art
  if (variant === 'portrait') return <div className="avatar-portrait">{art}</div>
  return <span className="avatar" aria-hidden="true">{art}</span>
}
