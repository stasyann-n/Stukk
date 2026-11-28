import { CandidateDoor } from '../components/Illustrations'
import Icon from '../components/Icon'
import { BottomNav, Wordmark } from '../components/Navigation'
import { guests, housing, money, roomName, schedules, study } from '../data/demo'
import type { Candidate, Preferences } from '../types/demo'

export default function DoorsPage({
  candidate, preferences, score, saved, pending, onNext, onKnock, onSave,
}: {
  candidate: Candidate
  preferences: Preferences
  score: number
  saved: boolean
  pending: boolean
  onNext: () => void
  onKnock: () => void
  onSave: () => void
}) {
  return (
    <>
      <main className="doors">
        <header className="doors__header">
          <Wordmark />
          <span className="doors__budget">{housing.city} · до {money(preferences.budget)}</span>
          <a className="icon-button" href="#rules/edit" aria-label="Параметри пошуку"><Icon name="filter" /></a>
        </header>

        <div className="doors__stage">
          <div className="doors__side doors__side--left" aria-hidden="true" />
          <a className="candidate" href={`#profile/${candidate.id}`} aria-label={`Профіль: ${candidate.name}, ${candidate.age}`}>
            <CandidateDoor tone={candidate.tone} />
            <div className="candidate__body">
              <div className="candidate__score"><strong>{score}%</strong><span>збіг</span></div>
              <h1>{candidate.name}, {candidate.age}</h1>
              <p className="candidate__study">{study(candidate)}</p>
              <ul className="candidate__tags">
                <li className="tag">{schedules[candidate.schedule]}</li>
                <li className="tag">Чистота {candidate.cleanliness}/5</li>
                <li className="tag">{candidate.hasCat ? 'Є кіт' : candidate.smokes ? 'Курить' : 'Без куріння'}</li>
                <li className="tag">Гості {guests[candidate.guests].toLowerCase()}</li>
              </ul>
              <p className="candidate__note">Шукає {roomName.object} біля метро {housing.moveIn}</p>
            </div>
          </a>
          <div className="doors__side doors__side--right" aria-hidden="true" />
        </div>

        <div className="doors__actions">
          <button className="icon-button" type="button" aria-label="Наступний кандидат" onClick={onNext}><Icon name="close" /></button>
          <button className="button button--primary" type="button" onClick={onKnock} disabled={pending}>
            <Icon name="knock" />{pending ? 'Стук надіслано' : 'Постукати'}
          </button>
          <button className="icon-button bookmark" type="button" aria-label="Зберегти профіль" aria-pressed={saved} onClick={onSave}>
            <Icon name="bookmark" />
          </button>
        </div>
      </main>
      <BottomNav active="doors" />
    </>
  )
}
