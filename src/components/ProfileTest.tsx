import { useEffect, useState, type FormEvent } from 'react'
import { cityOptions, findCityByName, universityById, universityOptions, type CatalogOption } from '../data/catalogs'
import { getOwnProfile, hasRequiredProfileFields, updateOwnProfile } from '../data/profiles'
import type { Profile, ProfileFields } from '../types/profile'

function profileError(error: unknown) {
  if (error instanceof Error) return error.message
  const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined
  if (code === 'PGRST205' || code === '42P01') return 'Таблиця профілів ще недоступна. Перевірте, чи застосована міграція.'
  if (code === 'PGRST116') return 'Профіль не знайдено. Перевірте вхід і заповнення профілів наявних акаунтів.'
  if (code === '23514') return 'Перевірте ім’я, коди з довідників і всі обов’язкові поля анкети.'
  return 'Не вдалося виконати запит до профілю. Перевірте з’єднання й повторіть.'
}

function ProfileSelect({ label, value, options, onChange }: {
  label: string
  value: string | null
  options: CatalogOption[]
  onChange: (value: string | null) => void
}) {
  return <label>{label}
    <select value={value ?? ''} onChange={(event) => onChange(event.target.value || null)}>
      <option value="">Оберіть зі списку</option>
      {value && !options.some((option) => option.id === value) && <option value={value}>Збережений код {value}</option>}
      {options.map((option) => <option key={option.id} value={option.id}>
        {option.name}{option.detail ? ` · ${option.detail}` : ''}
      </option>)}
    </select>
  </label>
}

export default function ProfileTest({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [completionChoice, setCompletionChoice] = useState<boolean>()

  useEffect(() => {
    const controller = new AbortController()
    getOwnProfile(userId, controller.signal).then(
      (profile) => { if (!controller.signal.aborted) setProfile(profile) },
      (error) => { if (!controller.signal.aborted) setError(profileError(error)) },
    )
    return () => controller.abort()
  }, [userId, attempt])

  function change(fields: Partial<Omit<ProfileFields, 'onboarding_completed'>>) {
    setProfile((current) => current && { ...current, ...fields })
    setError('')
    setNotice('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile || saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      setProfile(await updateOwnProfile(userId, { ...profile, onboarding_completed: completionChoice }))
      setCompletionChoice(undefined)
      setNotice('Профіль збережено.')
    } catch (error) {
      setError(profileError(error))
    } finally {
      setSaving(false)
    }
  }

  return <section>
    <h2>Мій профіль</h2>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!profile && (error
      ? <button type="button" onClick={() => { setError(''); setAttempt(attempt + 1) }}>Спробувати ще раз</button>
      : <p role="status">Завантажуємо профіль…</p>)}
    {profile && <form onSubmit={submit} aria-busy={saving}>
      <fieldset disabled={saving}>
        <legend>Мінімальна анкета</legend>
        <label>Ім’я
          <input value={profile.display_name ?? ''} maxLength={35}
            onChange={(event) => change({ display_name: event.target.value })} />
        </label>
        <ProfileSelect label="Університет" value={profile.university_id} options={universityOptions}
          onChange={(id) => {
            const university = id ? universityById.get(id) : undefined
            const suggestedCity = university ? findCityByName(university.city) : undefined
            change({ university_id: id, study_city_id: profile.study_city_id ?? suggestedCity?.id ?? null })
          }} />
        <ProfileSelect label="Місто навчання" value={profile.study_city_id} options={cityOptions}
          onChange={(id) => change({ study_city_id: id })} />
        <ProfileSelect label="Місто пошуку житла" value={profile.target_city_id} options={cityOptions}
          onChange={(id) => change({ target_city_id: id })} />
        <label className="auth-checkbox">
          <input type="checkbox" checked={completionChoice ?? (profile.onboarding_completed && hasRequiredProfileFields(profile))}
            onChange={(event) => {
              setCompletionChoice(event.target.checked)
              setError('')
              setNotice('')
            }} />
          Позначити анкету завершеною
        </label>
        <button type="submit">{saving ? 'Зберігаємо…' : 'Зберегти профіль'}</button>
      </fieldset>
    </form>}
  </section>
}
