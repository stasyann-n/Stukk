import { useEffect, useState, type FormEvent } from 'react'
import { cityOptions, findCityByName, universityById, universityOptions, type CatalogOption } from '../data/catalogs'
import { getProfile, hasRequiredProfileFields, updateProfile } from '../data/profiles'
import type { ProfilePatch } from '../types/api'
import type { Profile } from '../types/profile'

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

export default function ProfileTest() {
  const [savedProfile, setSavedProfile] = useState<Profile | null>(null)
  const [edits, setEdits] = useState<ProfilePatch>({})
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const profile = savedProfile && { ...savedProfile, ...edits }

  useEffect(() => {
    const controller = new AbortController()
    void getProfile({ signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return
      if (result.ok) setSavedProfile(result.data)
      else setError(result.error.message)
    })
    return () => controller.abort()
  }, [attempt])

  function change(fields: ProfilePatch) {
    setEdits((current) => ({ ...current, ...fields }))
    setError('')
    setNotice('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile || saving) return
    if (edits.onboarding_completed && !hasRequiredProfileFields(profile)) {
      setError('Для завершення анкети заповніть ім’я, університет, місто навчання та місто пошуку житла.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await updateProfile(edits)
      if (!result.ok) setError(result.error.message)
      else {
        setSavedProfile(result.data)
        setEdits({})
        setNotice('Профіль збережено.')
      }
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
          <input type="checkbox" checked={edits.onboarding_completed ?? (profile.onboarding_completed && hasRequiredProfileFields(profile))}
            onChange={(event) => change({ onboarding_completed: event.target.checked })} />
          Позначити анкету завершеною
        </label>
        <button type="submit" disabled={Object.keys(edits).length === 0}>{saving ? 'Зберігаємо…' : 'Зберегти профіль'}</button>
      </fieldset>
    </form>}
  </section>
}
