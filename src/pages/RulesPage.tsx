import { useRef, useState, type FormEvent } from 'react'
import AvatarEditor, { type AvatarSavePayload } from '../components/AvatarEditor'
import { Modal, Progress, Tiles } from '../components/Controls'
import { EntryDoors } from '../components/Illustrations'
import Icon from '../components/Icon'
import { ProfileFacts, ProfileIntro } from '../components/Student'
import { toggle } from '../data/actions'
import BudgetSlider from '../components/BudgetSlider'
import { CityPicker, DistrictPicker, UniversityPicker } from '../components/CatalogPicker'
import { cityById, findCityByName } from '../data/catalogs'
import { criteria, household, interests, living, rhythm, type Prompt } from '../data/questions'
import type { Criterion, StudentProfile } from '../types/demo'

const steps = [
  ['Хто за дверима?', 'Познайомся з майбутніми співмешканцями.'],
  ['Твій ритм', 'Як виглядає твій звичайний день?'],
  ['Правила твоїх дверей', 'Що в тебе вдома заведено?'],
  ['Життя за одними дверима', 'Розкажи, які домовленості підходять тобі.'],
  ['Кого шукаєш?', 'Де хочеш жити та що важливо у співжитті?'],
  ['Твоя особливість', 'Додай деталі, з яких легко почати знайомство.'],
] as const

function currentMonth() {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
}

function isAllowedMoveIn(value: string, minimum: string) {
  return !value || (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= minimum)
}

export function FinishedPage() {
  return <main className="screen entry survey-finished">
    <EntryDoors />
    <h1>Твої двері готові<span>!</span></h1>
    <p className="muted">Тепер можна шукати співмешканців і знайомитися.</p>
    <a className="button button--primary" href="#doors">Відкрити пошук</a>
  </main>
}

export default function RulesPage({ profile, step, editing, onChange, onStep, onFinish, onSaveAppearance, isAccount = false, account }: {
  profile: StudentProfile; step: number; editing: boolean; onChange: (patch: Partial<StudentProfile>) => void;
  onStep: (step: number) => void; onFinish: () => void
  onSaveAppearance?: (payload: AvatarSavePayload) => Promise<void> | void
  isAccount?: boolean
  account?: { busy: boolean; error: string; notice: string; onSave: () => void }
}) {
  const [preview, setPreview] = useState(false)
  const [editAvatar, setEditAvatar] = useState(false)
  const [direction, setDirection] = useState('forward')
  const [invalidName, setInvalidName] = useState(false)
  const [invalidMoveIn, setInvalidMoveIn] = useState<string>()
  const heading = useRef<HTMLHeadingElement>(null)
  const minimumMoveIn = currentMonth()
  const savedMoveInIsAllowed = isAllowedMoveIn(profile.moveIn, minimumMoveIn)

  function changeStep(next: number) {
    setDirection(next < step ? 'backward' : 'forward')
    onStep(next)
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  function next(event: FormEvent) {
    event.preventDefault()
    if (step === 0 && !profile.name.trim()) { setInvalidName(true); return }
    if (step === 4) {
      if (invalidMoveIn !== undefined) return
      if (!isAllowedMoveIn(profile.moveIn, currentMonth())) onChange({ moveIn: '' })
    }
    if (step === steps.length - 1) onFinish()
    else changeStep(step + 1)
  }

  function changeMoveIn(value: string) {
    if (!isAllowedMoveIn(value, currentMonth())) {
      setInvalidMoveIn(value)
      return
    }
    setInvalidMoveIn(undefined)
    onChange({ moveIn: value })
  }

  function questions(prompts: Prompt[]) {
    return prompts.map(({ key, label, options }) => <Tiles key={key} label={label} columns={options.length === 3 ? 3 : 2}
      options={options.map((label, value) => ({ value, label }))}
      selected={profile.answers[key] === undefined ? [] : [profile.answers[key]]}
      onChange={(value) => onChange({ answers: { ...profile.answers, [key]: value } })} />)
  }

  return <main className="screen survey">
    <header className="survey__header">
      <button type="button" className="back-link" aria-label="Назад" disabled={account?.busy} onClick={() => step > 0 ? changeStep(step - 1) : window.location.hash = editing ? 'me' : 'home'}><Icon name="back" /></button>
      <Progress step={step + 1} total={steps.length} />
    </header>
    <h1 ref={heading} tabIndex={-1}>{steps[step][0]}</h1>
    <p className="muted survey__hint">{steps[step][1]} {step > 0 && 'Відповідай тільки на те, чим хочеш поділитися.'}</p>
    <form className="survey__form" onSubmit={next} aria-busy={account?.busy}>
      <div className={`survey__content survey__content--${direction}`} key={step} inert={account?.busy}>
        {step === 0 && <>
          <div className="fields-pair">
            <label className="field">Ім’я
              <input required maxLength={35} value={profile.name} aria-invalid={invalidName || undefined}
                onChange={(event) => { onChange({ name: event.target.value }); setInvalidName(false) }} />
              {invalidName && <span className="conflict">Вкажи ім’я.</span>}
            </label>
            <label className="field">Вік<input required={!account} type="number" min="16" max="99" value={profile.age} onChange={(event) => onChange({ age: event.target.value })} /></label>
          </div>

          <div className="stack">
            <UniversityPicker value={profile.universityId} onChange={(university) => {
              if (!account) {
                onChange({ universityId: university?.id, university: university?.name ?? '', city: university?.city ?? '' })
                return
              }
              const suggested = university && !profile.studyCityId ? findCityByName(university.city) : undefined
              onChange({ universityId: university?.id, ...(suggested ? { studyCityId: suggested.id } : {}) })
            }} />
            {account ? <CityPicker label="Місто навчання" value={profile.studyCityId}
              onChange={(city) => onChange({ studyCityId: city?.id })} />
              : profile.universityId && <p className="muted">Місто навчання · {profile.city}</p>}
            {!profile.universityId && profile.university && <p className="muted">
              Раніше збережено: {profile.university}. Щоб оновити запис, обери заклад із довідника.
            </p>}
            <p className="muted">{account
              ? 'Для завершення анкети обери заклад із довідника. Якщо твого закладу немає, збережи чернетку.'
              : 'Доступна перевірена вибірка ЄДЕБО. Якщо твого закладу немає, продовж без вибору.'}</p>
          </div>
          <div className="fields-pair">
            <label className="field">Спеціальність<input maxLength={70} value={profile.major} onChange={(event) => onChange({ major: event.target.value })} /></label>
            <label className="field">Курс<select aria-label="Курс" value={profile.year} onChange={(event) => onChange({ year: event.target.value })}><option value="">Обери</option>
              {['1', '2', '3', '4', '5', '6'].map((year) => <option key={year}>{year}</option>)}
            </select></label>
          </div>

        </>}
        {step === 1 && questions(rhythm)}
        {step === 2 && questions(household)}
        {step === 3 && questions(living)}
        {step === 4 && <>
          <CityPicker label={account ? 'Місто пошуку житла' : 'Бажане місто'} value={profile.targetCityId} onChange={(city) => onChange({
            targetCity: city?.name ?? '', targetCityId: city?.id, districts: [],
          })} />
          {!profile.targetCityId && profile.targetCity && <p className="muted">Раніше збережене місто: {profile.targetCity}</p>}
          <DistrictPicker city={cityById.get(profile.targetCityId ?? '')} values={profile.districts} onChange={(districts) => onChange({ districts })} />
          <BudgetSlider label="Максимум на місяць" value={profile.budget} onChange={(budget) => onChange({ budget })} />
          <div className="fields-pair fields-pair--even">
            <div className="field">
              <label className="field">Орієнтовне заселення
                <input type="month" min={minimumMoveIn}
                  value={invalidMoveIn ?? (savedMoveInIsAllowed ? profile.moveIn : '')}
                  onChange={(event) => changeMoveIn(event.currentTarget.value)}
                  aria-invalid={invalidMoveIn !== undefined || undefined}
                  aria-describedby={invalidMoveIn !== undefined || !savedMoveInIsAllowed ? 'move-in-hint' : undefined} />
              </label>
              {invalidMoveIn !== undefined ? <span id="move-in-hint" className="conflict">Обери поточний або майбутній місяць.</span> :
                !savedMoveInIsAllowed && <span id="move-in-hint" className="muted">Збережений місяць уже минув. Можеш вибрати новий або залишити поле порожнім.</span>}
            </div>
            <label className="field">Кількість співмешканців<select aria-label="Кількість співмешканців" value={profile.roommates} onChange={(event) => onChange({ roommates: Number(event.target.value) })}><option value="0">Неважливо</option>
              {[1, 2, 3, 4, 5].map((number) => <option key={number}>{number}</option>)}
            </select></label>
          </div>
          <div className="panel stack">
            <Tiles label="Для мене принципово" multiple max={3} selected={profile.priorities}
              options={(Object.entries(criteria) as [Criterion, string][]).map(([value, label]) => ({ value, label }))}
              onChange={(value) => onChange({ priorities: toggle(profile.priorities, value) })} />
            <p className="muted"><span role="status">{profile.priorities.length}/3</span>. Обери до 3 умов, на які ти не готовий(-а) йти на компроміс. Ми врахуємо їх під час пошуку співмешканців.</p>
          </div>
        </>}
        {step === 5 && <>
          <Tiles label="Що любиш робити?" columns={3} multiple selected={profile.interests}
            options={interests.map(({ label, icon }) => ({ value: label, label, icon }))}
            onChange={(value) => onChange({ interests: toggle(profile.interests, value) })} />
          <label className="field">Кілька слів про себе<textarea rows={3} maxLength={420} value={profile.bio} onChange={(event) => onChange({ bio: event.target.value })} /></label>
          <label className="field">Якими ти бачиш ідеальних співмешканців?<textarea rows={3} maxLength={420} value={profile.ideal} onChange={(event) => onChange({ ideal: event.target.value })} /></label>
          <div className="fields-pair fields-pair--even">
            {onSaveAppearance && (
              <button type="button" className="button button--secondary" onClick={() => setEditAvatar(true)}>
                Налаштувати аватар
              </button>
            )}
            <button type="button" className="button button--secondary" onClick={() => setPreview(true)}>Попередній перегляд</button>
          </div>
        </>}
      </div>
      {account?.error && <p className="conflict" role="alert">{account.error}</p>}
      {account?.notice && <p role="status">{account.notice}</p>}
      <footer className="survey__actions">
        {step > 0 && <button type="button" className="button button--secondary" disabled={account?.busy} onClick={() => changeStep(step - 1)}>Назад</button>}
        <button type="submit" className="button button--primary" disabled={account?.busy}>{step === 5 ? editing ? 'Зберегти профіль' : 'Готово' : 'Далі'}</button>
        {account && <button type="button" className="button button--plain" disabled={account.busy} onClick={account.onSave}>
          {account.busy ? 'Зберігаємо…' : 'Зберегти зміни'}
        </button>}
      </footer>
    </form>
    {preview && <Modal title="Попередній перегляд" onClose={() => setPreview(false)}>
      <div className="stack"><ProfileIntro profile={profile} />{profile.bio && <p>{profile.bio}</p>}<ProfileFacts profile={profile} /></div>
    </Modal>}
    {editAvatar && onSaveAppearance && (
      <AvatarEditor
        avatar={profile.avatar}
        initialMode={profile.avatarMode ?? 'avatar'}
        savedPhotoUrl={profile.avatarPhotoUrl}
        isAccount={isAccount}
        onClose={() => setEditAvatar(false)}
        onSave={async (payload) => {
          await onSaveAppearance(payload)
          setEditAvatar(false)
        }}
      />
    )}
  </main>
}
