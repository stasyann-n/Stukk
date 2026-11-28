import { BackLink } from '../components/Navigation'
import { cleanlinessLevels, guests, housing, money, schedules } from '../data/demo'
import type { GuestFrequency, Preferences, Schedule } from '../types/demo'

const scheduleOptions = Object.entries(schedules) as [Schedule, string][]
const guestOptions = Object.entries(guests) as [GuestFrequency, string][]
const cleanlinessOptions = cleanlinessLevels.map((level) => [level, String(level)] as const)

function Choices<T extends string | number>({
  name, label, value, options, onChange, scale,
}: {
  name: string
  label: string
  value: T
  options: ReadonlyArray<readonly [T, string]>
  onChange: (value: T) => void
  scale?: boolean
}) {
  return (
    <fieldset className="rules__group">
      <legend className="eyebrow">{label}</legend>
      <div className="choices">
        {options.map(([option, text]) => (
          <label className="choice" key={option}>
            <input type="radio" name={name} value={option} checked={option === value} onChange={() => onChange(option)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {scale && <div className="rules__scale"><span>Творчий безлад</span><span>Бездоганно</span></div>}
    </fieldset>
  )
}

export default function RulesPage({
  preferences, onChange, fromApp,
}: {
  preferences: Preferences
  onChange: (preferences: Preferences) => void
  fromApp: boolean
}) {
  function set<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    onChange({ ...preferences, [key]: value })
  }

  const budgetProgress = 100 * (preferences.budget - housing.minBudget) / (housing.maxBudget - housing.minBudget)

  return (
    <main className="screen rules">
      <header className="rules__header">
        <BackLink href={fromApp ? '#doors' : '#home'} />
        <div className="rules__progress" role="img" aria-label="Крок 2 з 4">
          <span /><span /><span /><span />
        </div>
        <span aria-hidden="true" className="rules__step">2/4</span>
      </header>

      <h1>Правила твоїх<br />дверей</h1>
      <p className="rules__description">Що в тебе вдома не обговорюється?</p>

      <form className="rules__form" onSubmit={(event) => {
        event.preventDefault()
        window.location.hash = 'doors'
      }}>
        <Choices name="schedule" label="Режим дня" value={preferences.schedule} options={scheduleOptions} onChange={(value) => set('schedule', value)} />
        <Choices name="cleanliness" label="Чистота вдома" value={preferences.cleanliness} options={cleanlinessOptions} onChange={(value) => set('cleanliness', value)} scale />
        <Choices name="guests" label="Гості вдома" value={preferences.guests} options={guestOptions} onChange={(value) => set('guests', value)} />

        <fieldset className="rules__group">
          <legend className="eyebrow">Куріння та тварини</legend>
          <div className="choices">
            <label className="choice">
              <input type="checkbox" checked={preferences.smokeFree} onChange={(event) => set('smokeFree', event.target.checked)} />
              <span>Без куріння</span>
            </label>
            <label className="choice">
              <input type="checkbox" checked={preferences.catAllowed} onChange={(event) => set('catAllowed', event.target.checked)} />
              <span>Із котом — ок</span>
            </label>
          </div>
        </fieldset>

        <div className="rules__budget">
          <div className="rules__budget-label">
            <label htmlFor="rent-budget" className="eyebrow">Бюджет на місяць</label>
            <output htmlFor="rent-budget">до {money(preferences.budget)}</output>
          </div>
          <input
            id="rent-budget"
            type="range"
            min={housing.minBudget}
            max={housing.maxBudget}
            step={housing.budgetStep}
            value={preferences.budget}
            aria-valuetext={money(preferences.budget)}
            style={{ background: `linear-gradient(to right, var(--lime) ${budgetProgress}%, var(--range-track) ${budgetProgress}%)` }}
            onChange={(event) => set('budget', event.currentTarget.valueAsNumber)}
          />
        </div>

        <button className="button button--primary rules__next" type="submit">Далі</button>
      </form>
    </main>
  )
}
