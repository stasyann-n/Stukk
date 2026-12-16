import type { ReactNode } from 'react'
import AvatarPreview from './AvatarPreview'
import Icon from './Icon'
import { getCompatibility } from '../data/compatibility'
import { money, study } from '../data/demo'
import { criteria, household, living, rhythm, statuses, type Prompt } from '../data/questions'
import type { Student, StudentProfile } from '../types/demo'

export { default as Avatar } from './AvatarPreview'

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
      <dt>{label}<strong className={blocking ? 'conflict' : ''}>{blocking ? 'Розбіжність' : score === null ? 'Дані відсутні' : `${score}%`}</strong></dt>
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
    <AvatarPreview profile={profile} variant="portrait" />
    <div><h1>{profile.name || 'Твій профіль'}{profile.age && `, ${profile.age}`}</h1>
      <p>{[profile.university, study(profile), profile.city].filter(Boolean).join(' · ')}</p>
      <div className="item-tags"><span className="tag">{statuses[profile.status]}</span>
        {profile.verified && <span className="tag verified"><Icon name="check" />Студентство · демо</span>}
      </div>
    </div>
  </section>
}

export function StudentRow({ student, fit, href, saved, onSave, selection }: {
  student: Student; fit: ReturnType<typeof getCompatibility>; href: string; saved: boolean; onSave: () => void; selection?: ReactNode
}) {
  return <article className={`student-row panel${selection ? ' student-row--selectable' : ''}`}>
    <a href={href}><AvatarPreview profile={student} /><div><h2>{student.name}, {student.age}</h2><p className="muted">{student.city} · {study(student)}</p><Score fit={fit} /></div></a>
    <button type="button" className="icon-button bookmark" aria-pressed={saved} aria-label={`Зберегти профіль: ${student.name}`} onClick={onSave}><Icon name="bookmark" /></button>
    {selection}
  </article>
}

const cleaning = ['Лад щодня', 'Лад 2+ рази/тиж.', 'Лад щотижня', 'Лад за потреби']
const visitors = ['Гості рідко', 'Гості раз/міс.', 'Гості 2+ р./міс.', 'Гості щотижня', 'Часті гості']
const smoking = ['Без куріння', 'Курить надворі', 'Курить']

export function StudentCard({ student, fit }: { student: Student; fit: ReturnType<typeof getCompatibility> }) {
  const answers = student.answers
  const wake = answers.wake === 5 ? 'Гнучкий підйом' : rhythm[0].options[answers.wake ?? -1]
  const guests = answers.pets === 0 ? 'Має тварину' : visitors[answers.guests ?? -1]
  return <>
    <div className="candidate__art"><AvatarPreview profile={student} variant="card" /></div>
    <div className="candidate__body">
      <div className="candidate__score"><Score fit={fit} /></div>
      <div className="candidate__identity">
        <h2>{student.name}, <span>{student.age}</span></h2>
        <span className="candidate__city"><Icon name="location" />{student.city}</span>
      </div>
      <p className="candidate__study">{study(student)}</p>
      <ul className="candidate__tags">
        {wake && <li aria-label={`Підйом: ${wake}`}><Icon name="sunrise" />{wake}</li>}
        {answers.smoking !== undefined && <li><Icon name={answers.smoking === 0 ? 'noSmoke' : 'smoke'} />{smoking[answers.smoking]}</li>}
        {answers.clean !== undefined && <li aria-label={`Прибирання — ${household[0].options[answers.clean]}`}>
          <Icon name="spark" />{cleaning[answers.clean]}
        </li>}
        {guests && <li aria-label={answers.pets === 0 ? guests : `Гості — ${living[0].options[answers.guests ?? -1]}`}>
          <Icon name="group" />{guests}
        </li>}
      </ul>
      <p className="candidate__note">{student.bio}</p>
      <span className="candidate__details">Детальніше <Icon name="back" /></span>
    </div>
  </>
}
