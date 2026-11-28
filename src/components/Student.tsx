import { useRef, type PointerEvent } from 'react'
import { CandidateDoor } from './Illustrations'
import Icon from './Icon'
import { getCompatibility } from '../data/compatibility'
import { money, study } from '../data/demo'
import { criteria, household, living, rhythm, statuses, type Prompt } from '../data/questions'
import type { Student, StudentProfile } from '../types/demo'

const avatarTone = (profile: StudentProfile) => profile.avatar?.tone ?? ('id' in profile ? profile.tone : 'lavender')

export function Avatar({ profile }: { profile: StudentProfile }) {
  return <span className={`avatar tone-${avatarTone(profile)}`} aria-hidden="true">{profile.name.trim().slice(0, 1) || 'С'}</span>
}

export function Score({ fit }: { fit: ReturnType<typeof getCompatibility> }) {
  return <span className={`fit-label ${fit.blocking ? 'fit-label--conflict' : ''}`}>
    {fit.blocking ? 'Принципова розбіжність' : fit.score === null ? 'Поки мало даних' : `${fit.score}% ${fit.partial ? '· попередньо' : 'збіг'}`}
  </span>
}

export function FitDetails({ fit }: { fit: ReturnType<typeof getCompatibility> }) {
  return <section className="panel">
    <header className="panel-heading"><h2>Ваш збіг</h2><Score fit={fit} /></header>
    <p className="muted">{fit.blocking ? 'Принципова вимога має пріоритет. Перевір позначені критерії.' : 'Оцінка ґрунтується на заповнених відповідях.'}</p>
    <dl className="fit-details">{fit.rows.map(({ label, score, explanation, blocking }) => <div key={label}>
      <dt>{label}<strong className={blocking ? 'conflict' : ''}>{blocking ? 'Розбіжність' : score === null ? 'Бракує даних' : `${score}%`}</strong></dt>
      <dd>{explanation}</dd>
    </div>)}</dl>
  </section>
}

function Habits({ profile, title, prompts }: { profile: StudentProfile; title: string; prompts: Prompt[] }) {
  const known = prompts.filter(({ key }) => profile.answers[key] !== undefined)
  return <section className="panel"><h2>{title}</h2>
    {known.length ? <dl className="facts">{known.map(({ key, label, options }) =>
      <div key={key}><dt>{label}</dt><dd>{options[profile.answers[key] ?? -1]}</dd></div>)}</dl> :
      <p className="muted">Поки немає відповідей.</p>}
  </section>
}

export function ProfileFacts({ profile }: { profile: StudentProfile }) {
  const place = [profile.targetCity, ...profile.districts].filter(Boolean).join(' · ')
  return <div className="stack">
    <Habits title="Ритм дня" profile={profile} prompts={rhythm} />
    <Habits title="Побутові звички" profile={profile} prompts={household} />
    <Habits title="Спільне проживання" profile={profile} prompts={living} />
    <section className="panel">
      <h2>Інтереси</h2>
      {profile.interests.length ? <div className="item-tags">{profile.interests.map((item) => <span key={item} className="tag">{item}</span>)}</div> : <p className="muted">Поки не вказано.</p>}
    </section>
    <section className="panel">
      <h2>Побажання до співмешканців</h2>
      <dl className="facts">
        <div><dt>Місто й райони</dt><dd>{place || 'Поки не вказано'}</dd></div>
        <div><dt>Бюджет на місяць</dt><dd>{profile.budget ? money(profile.budget) : 'Поки не вказано'}</dd></div>
        {profile.moveIn && <div><dt>Заселення</dt><dd>{new Intl.DateTimeFormat('uk-UA', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${profile.moveIn}-01T00:00:00Z`))}</dd></div>}
        {profile.roommates > 0 && <div><dt>Бажана кількість співмешканців</dt><dd>{profile.roommates}</dd></div>}
        {profile.priorities.length > 0 && <div><dt>Для мене принципово</dt><dd>{profile.priorities.map((criterion) => criteria[criterion]).join(', ')}</dd></div>}
      </dl>
      {profile.ideal && <p>{profile.ideal}</p>}
    </section>
  </div>
}

export function ProfileIntro({ profile }: { profile: StudentProfile }) {
  return <section className="profile-identity">
    <CandidateDoor tone={avatarTone(profile)} small />
    <div><h1>{profile.name || 'Твій профіль'}{profile.age && `, ${profile.age}`}</h1>
      <p>{[profile.university, study(profile), profile.city].filter(Boolean).join(' · ')}</p>
      <div className="item-tags"><span className="tag">{statuses[profile.status]}</span>
        {profile.verified && <span className="tag verified"><Icon name="check" />Студентство · демо</span>}
      </div>
    </div>
  </section>
}

export function StudentRow({ student, fit, href, saved, onSave }: {
  student: Student; fit: ReturnType<typeof getCompatibility>; href: string; saved: boolean; onSave: () => void
}) {
  return <article className="student-row panel">
    <a href={href}><Avatar profile={student} /><div><h2>{student.name}, {student.age}</h2><p className="muted">{student.city} · {study(student)}</p><Score fit={fit} /></div></a>
    <button type="button" className="icon-button bookmark" aria-pressed={saved} aria-label={`Зберегти профіль: ${student.name}`} onClick={onSave}><Icon name="bookmark" /></button>
  </article>
}

export function StudentCard({ student, fit, saved, onSkip, onKnock, onSave }: {
  student: Student; fit: ReturnType<typeof getCompatibility>; saved: boolean;
  onSkip: () => void; onKnock: () => void; onSave: () => void
}) {
  const touch = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  function endSwipe(event: PointerEvent) {
    if (!touch.current) return
    const x = event.clientX - touch.current.x
    const y = event.clientY - touch.current.y
    touch.current = null
    if (Math.abs(x) < 56 || Math.abs(x) < 1.35 * Math.abs(y)) return
    swiped.current = true
    if (x < 0) onSkip()
    else onKnock()
  }

  const cleaning = ['Прибирає щодня', 'Прибирає 2+ рази/тиж.', 'Прибирає щотижня', 'Прибирає за потреби']
  const visitors = ['Майже без гостей', 'Гості раз на міс.', 'Гості кілька разів', 'Гості щотижня', 'Часті гості']
  const badges = [
    student.answers.wake === 5 ? 'Гнучкий підйом' : `Підйом ${rhythm[0].options[student.answers.wake ?? 0]}`,
    student.answers.smoking === 0 ? 'Без куріння' : 'Курить',
    cleaning[student.answers.clean ?? 3],
    student.answers.pets === 0 ? 'Має тварину' : visitors[student.answers.guests ?? 0],
  ]

  return <>
    <div className="doors__stage">
      <div className="doors__side doors__side--left" aria-hidden="true" />
      <a className="candidate" href={`#student/${student.id}/doors`} aria-label={`Профіль: ${student.name}, ${student.age}`}
        draggable={false} onPointerDown={(event) => { touch.current = { x: event.clientX, y: event.clientY }; swiped.current = false }}
        onPointerUp={endSwipe} onPointerCancel={() => { touch.current = null }}
        onClick={(event) => { if (swiped.current && event.detail !== 0) event.preventDefault() }}>
        <CandidateDoor tone={student.tone} />
        <div className="candidate__body">
          <div className="candidate__score"><Score fit={fit} /></div>
          <h2>{student.name}, {student.age}</h2>
          <p className="candidate__study">{study(student)} · {student.city}</p>
          <ul className="candidate__tags">{badges.map((badge) => <li className="tag" key={badge}>{badge}</li>)}</ul>
          <p className="candidate__note">{student.bio}</p>
        </div>
      </a>
      <div className="doors__side doors__side--right" aria-hidden="true" />
    </div>
    <div className="doors__actions">
      <button type="button" className="icon-button" aria-label="Пропустити" onClick={onSkip}><Icon name="close" /></button>
      <button type="button" className="button button--primary" onClick={onKnock}><Icon name="knock" />Постукати
      </button>
      <button type="button" className="icon-button bookmark" aria-label="Зберегти профіль" aria-pressed={saved} onClick={onSave}><Icon name="bookmark" /></button>
    </div>
  </>
}
