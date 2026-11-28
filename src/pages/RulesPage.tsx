import { useRef, useState, type FormEvent } from 'react'
import { Modal, Progress, SearchField, Tiles } from '../components/Controls'
import { EntryDoors } from '../components/Illustrations'
import Icon from '../components/Icon'
import { ProfileFacts, ProfileIntro } from '../components/Student'
import { toggle } from '../data/actions'
import { money } from '../data/demo'
import { cities, criteria, districtsByCity, household, interests, living, rhythm, tones, universities, type Prompt } from '../data/questions'
import type { Criterion, StudentProfile, Tone } from '../types/demo'

const steps = [
  ['Хто за дверима?', 'Познайомся з майбутніми співмешканцями.'],
  ['Твій ритм', 'Як виглядає твій звичайний день?'],
  ['Правила твоїх дверей', 'Що в тебе вдома заведено?'],
  ['Життя за одними дверима', 'Розкажи, які домовленості підходять тобі.'],
  ['Кого шукаєш?', 'Де хочеш жити та що важливо у співжитті?'],
  ['Твоя особливість', 'Додай деталі, з яких легко почати знайомство.'],
] as const

export function Districts({ city, values, onChange }: { city: string; values: string[]; onChange: (value: string[]) => void }) {
  const [district, setDistrict] = useState('')
  function addDistrict() {
    const value = district.trim()
    if (!value || values.includes(value)) return
    onChange([...values, value])
    setDistrict('')
  }
  return <div className="stack">
    <label className="field">Бажані райони
      <input list="districts" maxLength={35} value={district} onChange={(event) => setDistrict(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addDistrict() } }} />
    </label>
    <datalist id="districts">{(districtsByCity[city] ?? []).map((item) => <option key={item} value={item} />)}</datalist>
    <button type="button" className="chip" onClick={addDistrict} disabled={!district.trim() || values.includes(district.trim())}>Додати район</button>
    <div className="item-tags">{values.map((item) => <button type="button" className="chip" key={item}
      aria-label={`Видалити район: ${item}`} onClick={() => onChange(values.filter((value) => value !== item))}>{item} ×</button>)}</div>
  </div>
}

export function FinishedPage() {
  return <main className="screen entry survey-finished">
    <EntryDoors />
    <h1>Твої двері готові<span>!</span></h1>
    <p className="muted">Тепер можна шукати співмешканців і знайомитися.</p>
    <a className="button button--primary" href="#doors">Відкрити пошук</a>
  </main>
}

export default function RulesPage({ profile, step, editing, onChange, onStep, onFinish }: {
  profile: StudentProfile; step: number; editing: boolean; onChange: (patch: Partial<StudentProfile>) => void;
  onStep: (step: number) => void; onFinish: () => void
}) {
  const [preview, setPreview] = useState(false)
  const [direction, setDirection] = useState('forward')
  const [invalidName, setInvalidName] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  function changeStep(next: number) {
    setDirection(next < step ? 'backward' : 'forward')
    onStep(next)
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  function next(event: FormEvent) {
    event.preventDefault()
    if (step === 0 && !profile.name.trim()) { setInvalidName(true); return }
    if (step === steps.length - 1) onFinish()
    else changeStep(step + 1)
  }

  function questions(prompts: Prompt[]) {
    return prompts.map(({ key, label, options }) => <Tiles key={key} label={label} columns={options.length === 3 ? 3 : 2}
      options={options.map((label, value) => ({ value, label }))}
      selected={profile.answers[key] === undefined ? [] : [profile.answers[key]]}
      onChange={(value) => onChange({ answers: { ...profile.answers, [key]: value } })} />)
  }

  return <main className="screen survey">
    <header className="survey__header">
      <button type="button" className="back-link" aria-label="Назад" onClick={() => step > 0 ? changeStep(step - 1) : window.location.hash = editing ? 'me' : 'home'}><Icon name="back" /></button>
      <Progress step={step + 1} total={steps.length} />
    </header>
    <h1 ref={heading} tabIndex={-1}>{steps[step][0]}</h1>
    <p className="muted survey__hint">{steps[step][1]} {step > 0 && 'Відповідай тільки на те, чим хочеш поділитися.'}</p>
    <form className="survey__form" onSubmit={next}>
      <div className={`survey__content survey__content--${direction}`} key={step}>
        {step === 0 && <>
          <div className="fields-pair">
            <label className="field">Ім’я
              <input required maxLength={35} value={profile.name} aria-invalid={invalidName || undefined}
                onChange={(event) => { onChange({ name: event.target.value }); setInvalidName(false) }} />
              {invalidName && <span className="conflict">Вкажи ім’я.</span>}
            </label>
            <label className="field">Вік<input required type="number" min="16" max="99" value={profile.age} onChange={(event) => onChange({ age: event.target.value })} /></label>
          </div>
          <SearchField label="Університет" value={profile.university} choices={universities} onChange={(university) => onChange({ university })} />
          <div className="fields-pair">
            <label className="field">Спеціальність<input maxLength={70} value={profile.major} onChange={(event) => onChange({ major: event.target.value })} /></label>
            <label className="field">Курс<select aria-label="Курс" value={profile.year} onChange={(event) => onChange({ year: event.target.value })}><option value="">Обери</option>
              {['1', '2', '3', '4', '5', '6'].map((year) => <option key={year}>{year}</option>)}
            </select></label>
          </div>
          <SearchField label="Місто навчання" value={profile.city} choices={cities} onChange={(city) => onChange({ city })} />
          <Tiles label="Аватар" columns={3} selected={[profile.tone]} options={(Object.entries(tones) as [Tone, string][]).map(([value, label]) => ({ value, label, icon: '◒' }))}
            onChange={(tone) => onChange({ tone })} />
        </>}
        {step === 1 && questions(rhythm)}
        {step === 2 && questions(household)}
        {step === 3 && questions(living)}
        {step === 4 && <>
          <SearchField label="Бажане місто" value={profile.targetCity} choices={cities} onChange={(targetCity) => onChange({ targetCity, districts: [] })} />
          <Districts city={profile.targetCity || profile.city} values={profile.districts} onChange={(districts) => onChange({ districts })} />
          <label className="field budget-field">Максимум на місяць · {profile.budget ? money(profile.budget) : 'Не визначено'}
            <input type="range" min="0" max="25000" step="500" value={profile.budget} aria-valuetext={profile.budget ? money(profile.budget) : 'Не визначено'}
              onChange={(event) => onChange({ budget: event.target.valueAsNumber })} />
          </label>
          <div className="fields-pair fields-pair--even">
            <label className="field">Орієнтовне заселення<input type="month" value={profile.moveIn} onChange={(event) => onChange({ moveIn: event.target.value })} /></label>
            <label className="field">Кількість співмешканців<select aria-label="Кількість співмешканців" value={profile.roommates} onChange={(event) => onChange({ roommates: Number(event.target.value) })}><option value="0">Неважливо</option>
              {[1, 2, 3, 4, 5].map((number) => <option key={number}>{number}</option>)}
            </select></label>
          </div>
          <label className="toggle-field"><input type="checkbox" checked={profile.joinGroup} onChange={(event) => onChange({ joinGroup: event.target.checked })} />Готовий/-а приєднатися до групи</label>
          <div className="panel stack">
            <Tiles label="Для мене принципово" multiple max={3} selected={profile.priorities}
              options={(Object.entries(criteria) as [Criterion, string][]).map(([value, label]) => ({ value, label }))}
              onChange={(value) => onChange({ priorities: toggle(profile.priorities, value) })} />
            <p className="muted">{profile.priorities.length}/3. Відомі несумісності за цими вимогами позначаються окремо.</p>
          </div>
        </>}
        {step === 5 && <>
          <Tiles label="Що любиш робити?" columns={3} multiple selected={profile.interests}
            options={interests.map(({ label, icon }) => ({ value: label, label, icon }))}
            onChange={(value) => onChange({ interests: toggle(profile.interests, value) })} />
          <label className="field">Кілька слів про себе<textarea rows={3} maxLength={420} value={profile.bio} onChange={(event) => onChange({ bio: event.target.value })} /></label>
          <label className="field">Якими ти бачиш ідеальних співмешканців?<textarea rows={3} maxLength={420} value={profile.ideal} onChange={(event) => onChange({ ideal: event.target.value })} /></label>
          <button type="button" className="button button--secondary" onClick={() => setPreview(true)}>Попередній перегляд</button>
        </>}
      </div>
      <footer className="survey__actions">
        {step > 0 && <button type="button" className="button button--secondary" onClick={() => changeStep(step - 1)}>Назад</button>}
        <button type="submit" className="button button--primary">{step === 5 ? editing ? 'Зберегти профіль' : 'Готово' : 'Далі'}</button>
      </footer>
    </form>
    {preview && <Modal title="Попередній перегляд" onClose={() => setPreview(false)}>
      <div className="stack"><ProfileIntro profile={profile} />{profile.bio && <p>{profile.bio}</p>}<ProfileFacts profile={profile} /></div>
    </Modal>}
  </main>
}
