import { useEffect, useId, useState, type CSSProperties } from 'react'
import { avatarFrame, CandidateDoor, compactAvatarViewBox } from './Illustrations'
import {
  clothingColors,
  eyeColors,
  hairColors,
  skinColors,
  toneColors,
  type CustomAvatar,
} from '../data/avatar'
import { groupColors, type GroupColor } from '../data/groupColors'
import type { StudentProfile } from '../types/demo'

const faces: Record<CustomAvatar['face'], string> = {
  round: 'M40 68c0-24 12-35 32-35s32 11 32 35v14a32 32 0 0 1-64 0Z',
  oval: 'M43 66c0-22 11-35 29-35s29 13 29 35v16c0 22-13 37-29 37S43 104 43 82Z',
  softSquare: 'M39 64c0-23 14-31 33-31s33 8 33 31v23c0 19-13 29-33 29S39 106 39 87Z',
  heart: 'M39 64c0-22 14-31 33-31s33 9 33 31c0 24-15 44-33 49-18-5-33-25-33-49Z',
  long: 'M44 63c0-22 10-34 28-34s28 12 28 34v21c0 22-11 36-28 36S44 106 44 84Z',
}

const hairstyles: Record<CustomAvatar['hair'], string> = {
  wave: 'M37 66V54c0-22 15-33 35-33 5-7 14-6 23-1 12 6 18 18 16 31l-5 16-5-15c-2-7-8-11-14-14-10 13-22 18-38 18l-9 15Z',
  crop: 'M38 62v-9c0-20 15-30 34-30 16 0 27 5 34 17l3 22-8-10-5-10c-12 5-18 5-26 0-7 5-16 7-23 6l-7 17Z',
  bob: 'M35 74V57c0-23 15-36 37-36s37 13 37 36v17l-8-10c-1-14-13-21-25-27-5 15-20 19-32 23l-5 16Z',
  bun: 'M37 69V57c0-23 16-34 35-34 22 0 37 13 37 34v12l-7-7c-3-13-13-22-24-27-7 12-20 20-34 23l-4 13Z',
  longStraight: 'M36 67V54c0-22 15-34 36-34s36 12 36 34v13l-6-8c-5-13-16-19-30-22-14 3-25 9-30 22Z',
  medium: 'M36 68V55c0-22 16-34 36-34s36 12 36 34v13l-7-9c-3-12-13-19-24-23-7 10-20 16-35 18l-6 14Z',
  curly: 'M38 64c-2-10 3-21 11-26 4-9 13-15 23-15 10 0 19 6 23 15 8 5 13 16 11 26l-7-7c-3-7-8-10-14-9-4 5-10 7-13 6-4 1-10-1-13-6-6-1-11 2-14 9Z',
  afro: 'M38 65v-9c0-18 14-29 34-29s34 11 34 29v9l-6-9c-6-9-16-14-28-14s-22 5-28 14Z',
  pixie: 'M38 63V51c0-20 15-29 35-29 17 0 32 9 34 25l1 15-7-10c-4-9-13-13-22-13-9 7-20 11-33 11l-8 13Z',
  ponytail: 'M38 66V54c0-21 15-32 34-32s34 11 34 32v12l-6-9c-6-10-16-16-28-18-12 2-22 8-28 18Z',
  lowBun: 'M38 66V55c0-21 15-32 34-32s34 11 34 32v11l-6-8c-4-11-15-18-28-21-13 3-24 10-28 21Z',
  braids: 'M39 63V53c0-20 14-31 33-31s33 11 33 31v10l-6-8c-6-9-15-14-27-16-12 2-21 7-27 16Z',
  sidePart: 'M38 64V52c0-20 14-31 35-31 18 0 32 10 33 27l1 16-7-11c-5-8-12-12-20-13-8 10-19 15-35 16l-7 8Z',
  buzz: 'M39 62v-8c0-18 14-27 33-27s33 9 33 27v8l-5-10c-6-8-16-11-28-11s-22 3-28 11Z',
  undercut: 'M42 52c0-19 13-32 31-32 17 0 30 9 31 24l-5 6c-7-5-15-7-23-7-10 7-20 9-29 9l-5 6Z',
  bald: '',
}

function EyeShape({ x, y, style, color }: { x: number; y: number; style: CustomAvatar['eyes']; color: string }) {
  const stroke = '#292137'
  if (style === 'happy') {
    return <path d={`M${x - 4} ${y + 1}q4-5 8 0`} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
  }
  if (style === 'calm') {
    return <path d={`M${x - 4} ${y + 1}q4 4 8 0`} fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
  }
  if (style === 'wide') {
    return (
      <g>
        <circle cx={x} cy={y} r="4.8" fill="#ffffff" stroke={stroke} strokeWidth="1.4" />
        <circle cx={x} cy={y} r="2.7" fill={color} />
        <circle cx={x - 1} cy={y - 1.1} r="0.9" fill="#ffffff" />
      </g>
    )
  }
  if (color === '#292137') {
    return <circle cx={x} cy={y} r="3.3" fill={stroke} />
  }
  return (
    <g>
      <circle cx={x} cy={y} r="3.8" fill={color} stroke={stroke} strokeWidth="1" />
      <circle cx={x} cy={y} r="1.8" fill={stroke} />
      <circle cx={x - 1} cy={y - 1} r="0.8" fill="#ffffff" />
    </g>
  )
}

function Eyebrows({ style, stroke }: { style: CustomAvatar['eyebrows']; stroke: string }) {
  if (style === 'none') return null
  if (style === 'thick') {
    return <path d="M51 67q7-3 13 0m16 0q6-3 13 0" fill="none" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
  }
  if (style === 'arched') {
    return <path d="M52 67q6-5 12-1m16 0q6-4 12 1" fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
  }
  if (style === 'straight') {
    return <path d="M52 67h12m16 0h12" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
  }
  return <path d="M52 67q6-2.5 12 0m16 0q6-2.5 12 0" fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
}

function Mouth({ style, stroke }: { style: CustomAvatar['mouth']; stroke: string }) {
  if (style === 'calm') {
    return <path d="M68 95h8" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
  }
  if (style === 'openSmile') {
    return <path d="M64 92q8 11 16 0Z" fill="#5e2334" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
  }
  if (style === 'smirk') {
    return <path d="M66 95q7 3 13-2" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
  }
  if (style === 'surprised') {
    return <ellipse cx="72" cy="95" rx="3.4" ry="4.2" fill="#5e2334" stroke={stroke} strokeWidth="1.8" />
  }
  return <path d="M66 93q6 8 12 0" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
}

function FacialHair({ style, hair, stroke }: { style: CustomAvatar['facialHair']; hair: string; stroke: string }) {
  if (style === 'none') return null
  if (style === 'stubble') {
    return (
      <g fill={hair} opacity=".45">
        <circle cx="52" cy="96" r="1.2" /><circle cx="57" cy="102" r="1.2" /><circle cx="64" cy="106" r="1.2" />
        <circle cx="72" cy="108" r="1.2" /><circle cx="80" cy="106" r="1.2" /><circle cx="87" cy="102" r="1.2" />
        <circle cx="92" cy="96" r="1.2" /><circle cx="66" cy="101" r="1" /><circle cx="78" cy="101" r="1" />
      </g>
    )
  }
  if (style === 'mustache') {
    return <path d="M62 90q5-4 10 0q5-4 10 0q-5 3-10 1q-5 2-10-1Z" fill={hair} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
  }
  if (style === 'goatee') {
    return <path d="M65 100q7 4 14 0c0 9-3 14-7 14s-7-5-7-14Z" fill={hair} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
  }
  if (style === 'shortBeard') {
    return (
      <path
        d="M44 86c0 18 12 29 28 29s28-11 28-29l-5 1c-3 10-11 16-23 16s-20-6-23-16Z"
        fill={hair}
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    )
  }
  return (
    <path
      d="M41 82c-1 22 12 37 31 37s32-15 31-37l-5 2c-3 11-11 17-26 17s-23-6-26-17Z"
      fill={hair}
      stroke={stroke}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  )
}

export function AvatarArt({ avatar, accent, compact = false }: { avatar: CustomAvatar; accent?: GroupColor; compact?: boolean }) {
  const mask = useId()
  const background = accent ? groupColors[accent].hex : toneColors[avatar.tone]
  const hair = hairColors[avatar.hairColor]
  const skin = skinColors[avatar.skinTone]
  const eye = eyeColors[avatar.eyeColor]
  const d = '#292137'
  const clothFill = avatar.clothingColor === 'auto'
    ? (avatar.clothing === 'shirt' ? '#eee5f8' : '#443660')
    : clothingColors[avatar.clothingColor]

  return (
    <svg aria-hidden="true" viewBox={compact ? compactAvatarViewBox : '0 0 144 160'} className="avatar-art">
      <defs><clipPath id={mask}><path d={avatarFrame} /></clipPath></defs>
      <g clipPath={`url(#${mask})`}>
        <path d={avatarFrame} fill={background} />

        {avatar.decoration === 'arch' && (
          <path d="M21 156V73a51 51 0 0 1 102 0v83" fill="none" stroke="#332845" strokeWidth="2" opacity=".42" />
        )}
        {avatar.decoration === 'stars' && (
          <g fill="#382944" opacity=".76">
            <path d="m25 64 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
            <path d="m118 47 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
            <circle cx="120" cy="93" r="2" />
          </g>
        )}
        {avatar.decoration === 'dots' && (
          <g fill="#382944" opacity=".36">
            <circle cx="26" cy="54" r="3" /><circle cx="34" cy="40" r="2" />
            <circle cx="117" cy="56" r="3.5" /><circle cx="120" cy="84" r="2.2" />
            <circle cx="24" cy="96" r="2.5" /><circle cx="109" cy="36" r="2" />
          </g>
        )}
        {avatar.decoration === 'waves' && (
          <g fill="none" stroke="#332845" strokeWidth="2" opacity=".35" strokeLinecap="round">
            <path d="M12 52q12-7 24 0t24 0" /><path d="M84 44q12-7 24 0t24 0" />
            <path d="M10 100q12-7 24 0" /><path d="M110 96q12-7 24 0" />
          </g>
        )}

        {/* Back hair silhouettes */}
        {avatar.hair === 'bun' && <circle cx="73" cy="21" r="14" fill={hair} stroke={d} strokeWidth="1.5" />}
        {avatar.hair === 'bob' && (
          <path d="M34 58a38 38 0 0 1 76 0v43c-10 7-22 8-38 8s-28-1-38-8Z" fill={hair} stroke={d} strokeWidth="1.5" />
        )}
        {avatar.hair === 'longStraight' && (
          <path d="M31 60a41 41 0 0 1 82 0v84c-8 6-18 8-28 8H59c-10 0-20-2-28-8Z" fill={hair} stroke={d} strokeWidth="1.5" />
        )}
        {avatar.hair === 'medium' && (
          <path d="M33 60a39 39 0 0 1 78 0v62c-9 6-20 8-39 8s-30-2-39-8Z" fill={hair} stroke={d} strokeWidth="1.5" />
        )}
        {avatar.hair === 'curly' && (
          <path
            d="M34 95c-7-4-9-15-4-23-4-8-2-19 5-25 1-11 11-20 22-21 8-8 22-8 30 0 11 1 21 10 22 21 7 6 9 17 5 25 5 8 3 19-4 23-4 9-14 14-24 12-9 3-20 3-28 0-10 2-20-3-24-12Z"
            fill={hair}
            stroke={d}
            strokeWidth="1.5"
          />
        )}
        {avatar.hair === 'afro' && (
          <path
            d="M72 13c26 0 47 18 47 43 4 11 1 25-7 33-5 10-16 16-28 15H60c-12 1-23-5-28-15-8-8-11-22-7-33 0-25 21-43 47-43Z"
            fill={hair}
            stroke={d}
            strokeWidth="1.5"
          />
        )}
        {avatar.hair === 'ponytail' && (
          <g>
            <path d="M98 44c16 3 24 20 20 42-3 14-10 22-16 24-4-12-2-26 2-38 2-8-1-16-6-20Z" fill={hair} stroke={d} strokeWidth="1.5" />
            <circle cx="101" cy="46" r="4" fill={background} stroke={d} strokeWidth="1.5" />
          </g>
        )}
        {avatar.hair === 'lowBun' && (
          <g>
            <circle cx="37" cy="96" r="12" fill={hair} stroke={d} strokeWidth="1.5" />
            <path d="M43 89q4 7 0 14" fill="none" stroke={background} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {/* Torso & Clothing */}
        <path d="M19 156c4-25 22-35 43-40l2-12h16l2 12c21 5 39 15 43 40Z" fill={clothFill} stroke={d} strokeWidth="2" />
        <path d="M63 112q9 7 18 0v8q-9 11-18 0Z" fill={skin} stroke={d} strokeWidth="2" />
        {avatar.clothing === 'hoodie' && (
          <path
            d="M45 124c7-9 11-10 18-9-1 6 7 10 9 12 2-2 10-6 9-12 7-1 11 0 18 9l-22 13v15h-5v-14Z"
            fill="#63527c"
            stroke={d}
            strokeWidth="1.6"
          />
        )}
        {avatar.clothing === 'sweater' && (
          <path d="M27 140q45 13 90 0v7q-45 13-90 0Z" fill={background} opacity=".9" />
        )}
        {avatar.clothing === 'shirt' && (
          <path d="m60 119 12 10-8 9-12-15m32-4-12 10 8 9 12-15m-20 7v26" fill="none" stroke={d} strokeWidth="2" />
        )}
        {avatar.clothing === 'tshirt' && (
          <path d="M55 117q17 15 34 0" fill="none" stroke={d} strokeWidth="2.2" strokeLinecap="round" />
        )}
        {avatar.clothing === 'turtleneck' && (
          <path d="M58 109h28v15q-14 7-28 0Z" fill={clothFill} stroke={d} strokeWidth="1.8" strokeLinejoin="round" />
        )}
        {avatar.clothing === 'jacket' && (
          <g>
            <path d="M61 118h22v38H61Z" fill="#eee5f8" stroke={d} strokeWidth="1.8" />
            <path d="M55 118l9 38m25-38l-9 38" fill="none" stroke={d} strokeWidth="2" />
          </g>
        )}

        {/* Braids hanging over shoulders */}
        {avatar.hair === 'braids' && (
          <g fill={hair} stroke={d} strokeWidth="1.5">
            <rect x="35" y="79" width="11" height="44" rx="5.5" />
            <rect x="98" y="79" width="11" height="44" rx="5.5" />
            <path d="M35 93h11m-11 12h11m52-12h11m-11 12h11" stroke={d} strokeWidth="1.3" />
          </g>
        )}

        {/* Ears & Face */}
        <g fill={skin} stroke={d} strokeWidth="2">
          <circle cx="40" cy="77" r="7" />
          <circle cx="104" cy="77" r="7" />
          <path d={faces[avatar.face]} />
        </g>

        {/* Blush & Freckles */}
        <path d="M54 88h5m26 0h5" fill="none" stroke="#d58076" strokeWidth="2.5" strokeLinecap="round" />
        {avatar.freckles === 'light' && (
          <g fill="#9e5a47" opacity=".75">
            <circle cx="51" cy="84" r="1.1" /><circle cx="55" cy="86" r="1" /><circle cx="59" cy="84" r="1.1" />
            <circle cx="85" cy="84" r="1.1" /><circle cx="89" cy="86" r="1" /><circle cx="93" cy="84" r="1.1" />
          </g>
        )}

        {/* Facial hair */}
        <FacialHair style={avatar.facialHair} hair={hair} stroke={d} />

        {/* Front hair */}
        {hairstyles[avatar.hair] && (
          <path d={hairstyles[avatar.hair]} fill={hair} stroke={d} strokeWidth="1.5" strokeLinejoin="round" />
        )}

        {/* Eyebrows, Eyes & Mouth */}
        <Eyebrows style={avatar.eyebrows} stroke={d} />
        <EyeShape x={58} y={76} style={avatar.eyes === 'wink' ? 'classic' : avatar.eyes} color={eye} />
        {avatar.eyes === 'wink'
          ? <path d="M83 77q4-4 8 0" fill="none" stroke={d} strokeWidth="2.5" strokeLinecap="round" />
          : <EyeShape x={86} y={76} style={avatar.eyes} color={eye} />}
        <Mouth style={avatar.mouth} stroke={d} />

        {/* Glasses */}
        {avatar.glasses !== 'none' && (
          <g fill="none" stroke={d} strokeWidth="2.3">
            {avatar.glasses === 'round' && (
              <>
                <circle cx="58" cy="77" r="10" />
                <circle cx="86" cy="77" r="10" />
                <path d="M68 76h8m-36-2h7m50 0h7" />
              </>
            )}
            {avatar.glasses === 'square' && (
              <>
                <rect x="47" y="68" width="22" height="17" rx="4" />
                <rect x="75" y="68" width="22" height="17" rx="4" />
                <path d="M68 76h8m-36-2h7m50 0h7" />
              </>
            )}
            {avatar.glasses === 'sunglasses' && (
              <>
                <rect x="46" y="68" width="23" height="17" rx="5" fill="#292137" fillOpacity=".88" />
                <rect x="75" y="68" width="23" height="17" rx="5" fill="#292137" fillOpacity=".88" />
                <path d="M51 73l5 5m24-5l5 5" stroke="#b8a8ff" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
                <path d="M69 75h6m-36-2h7m51 0h7" />
              </>
            )}
            {avatar.glasses === 'catEye' && (
              <>
                <path d="M46 70l22 2v8c0 5-5 8-11 8s-11-3-11-8Z" />
                <path d="M98 70l-22 2v8c0 5 5 8 11 8s11-3 11-8Z" />
                <path d="M68 75h8m-36-3h6m52 0h6" />
              </>
            )}
          </g>
        )}

        {/* Hats */}
        {avatar.hat === 'beanie' && (
          <g stroke={d} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M36 53c0-21 15-33 36-33s36 12 36 33Z" fill="#fe7864" />
            <rect x="34" y="48" width="76" height="11" rx="5" fill="#ff9685" />
            <path d="M52 48v11m20-11v11m20-11v11" strokeWidth="1.4" opacity=".65" />
          </g>
        )}
        {avatar.hat === 'cap' && (
          <g stroke={d} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M37 52c0-20 15-31 35-31s35 11 35 31Z" fill="#6d59a8" />
            <path d="M34 51q38-8 82 3l-6 5q-38-7-71 0Z" fill="#4f3e82" />
          </g>
        )}
        {avatar.hat === 'headband' && (
          <path
            d="M38 56c6-17 19-26 34-26s28 9 34 26l-6 5c-5-15-15-22-28-22s-23 7-28 22Z"
            fill="#d6ff3f"
            stroke={d}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}

        {/* Accessories */}
        {(avatar.accessory === 'earring' || avatar.accessory === 'earringsPair') && (
          <circle cx="104" cy="87" r="4" fill="#fff1a3" stroke={d} strokeWidth="1.5" />
        )}
        {avatar.accessory === 'earringsPair' && (
          <circle cx="40" cy="87" r="4" fill="#fff1a3" stroke={d} strokeWidth="1.5" />
        )}
        {avatar.accessory === 'headphones' && (
          <g fill="#7e69b3" stroke={d} strokeWidth="2">
            <path d="M35 76V59a37 37 0 0 1 74 0v17" fill="none" strokeWidth="5" />
            <rect x="30" y="68" width="11" height="23" rx="5" />
            <rect x="103" y="68" width="11" height="23" rx="5" />
          </g>
        )}
        {avatar.accessory === 'pin' && (
          <path d="m97 133 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#fff1a3" stroke={d} strokeWidth="1.5" />
        )}
      </g>
      <path d={avatarFrame} fill="none" stroke={accent ? background : '#382e50'} strokeWidth="2" />
    </svg>
  )
}

export default function AvatarPreview({ profile, accent, variant = 'compact' }: {
  profile: StudentProfile; accent?: GroupColor; variant?: 'compact' | 'portrait' | 'card'
}) {
  const [photoFailed, setPhotoFailed] = useState(false)
  const photoUrl = profile.avatarMode === 'photo' ? profile.avatarPhotoUrl : undefined

  useEffect(() => {
    setPhotoFailed(false)
  }, [photoUrl])

  const tone = 'id' in profile ? profile.tone : 'lavender'
  const showPhoto = Boolean(photoUrl && !photoFailed)

  const art = showPhoto ? (
    <img
      src={photoUrl}
      alt=""
      aria-hidden="true"
      className="avatar-photo"
      onError={() => setPhotoFailed(true)}
    />
  ) : profile.avatar ? (
    <AvatarArt avatar={profile.avatar} accent={accent} compact={variant === 'compact'} />
  ) : (
    <CandidateDoor tone={tone} accent={accent && groupColors[accent].hex} small={variant !== 'card'} />
  )

  if (variant === 'card') {
    if (showPhoto) {
      const cardTone = accent ? groupColors[accent].hex : profile.avatar ? toneColors[profile.avatar.tone] : undefined
      return (
        <div
          className={`candidate__portrait candidate__portrait--photo tone-${tone}`}
          style={cardTone ? ({ '--art': cardTone } as CSSProperties) : undefined}
        >
          {art}
        </div>
      )
    }
    return profile.avatar ? (
      <div
        className={`candidate__portrait tone-${profile.avatar.tone}`}
        style={{ '--art': toneColors[profile.avatar.tone] } as CSSProperties}
      >
        {art}
      </div>
    ) : art
  }

  if (variant === 'portrait') {
    return (
      <div
        className={`avatar-portrait${showPhoto ? ' avatar-portrait--photo' : ''}`}
        style={accent ? ({ '--avatar-ring': groupColors[accent].hex } as CSSProperties) : undefined}
      >
        {art}
      </div>
    )
  }

  return (
    <span
      className={`avatar${showPhoto ? ' avatar--photo' : ''}`}
      style={accent ? ({ '--avatar-ring': groupColors[accent].hex } as CSSProperties) : undefined}
      aria-hidden="true"
    >
      {art}
    </span>
  )
}
