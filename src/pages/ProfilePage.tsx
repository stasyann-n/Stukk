import Icon from '../components/Icon'
import { CandidateDoor } from '../components/Illustrations'
import { BackLink } from '../components/Navigation'
import { getCompatibility } from '../data/compatibility'
import { study } from '../data/demo'
import type { Candidate, Preferences } from '../types/demo'

export default function ProfilePage({
  candidate, preferences, pending, fromChat, onNext, onKnock,
}: {
  candidate: Candidate
  preferences: Preferences
  pending: boolean
  fromChat: boolean
  onNext: () => void
  onKnock: () => void
}) {
  const { total, breakdown } = getCompatibility(preferences, candidate)

  return (
    <main className="screen profile">
      <header className="profile__header">
        <BackLink href={fromChat ? `#chat/${candidate.id}` : '#doors'} circle />
      </header>
      <section className="profile__intro" aria-label="Про студента">
        <CandidateDoor tone={candidate.tone === 'coral' ? 'lavender' : candidate.tone} small />
        <div className="profile__identity">
          <h1>{candidate.name},<br />{candidate.age}</h1>
          <p>{study(candidate)}</p>
          <span className="tag profile__student"><Icon name="check" />{candidate.studentLabel}</span>
        </div>
      </section>

      <section className="profile__compatibility" aria-labelledby="compatibility-title">
        <div className="profile__score">
          <h2 className="eyebrow" id="compatibility-title">Ваш збіг</h2>
          <strong>{total}%</strong>
        </div>
        <dl className="score-list">
          {breakdown.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <span className="score-list__meter" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, index) => (
                    <span key={index} className={index < Math.round(value / 10) ? 'filled' : undefined} />
                  ))}
                </span>
                <strong>{value}%</strong>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="profile__about" aria-labelledby="about-title">
        <h2 className="eyebrow" id="about-title">Про мене</h2>
        <p>{candidate.bio}</p>
        <ul className="profile__interests">
          {candidate.interests.map((interest) => <li className="tag" key={interest}>{interest}</li>)}
        </ul>
      </section>

      <div className="profile__actions">
        <button className="button button--secondary" type="button" onClick={onNext}>Далі</button>
        <button className="button button--primary" type="button" onClick={onKnock} disabled={pending}>
          <Icon name="knock" />{pending ? 'Стук надіслано' : fromChat ? 'До чату' : 'Постукати'}
        </button>
      </div>
    </main>
  )
}
