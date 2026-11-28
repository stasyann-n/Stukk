import { useState, type FormEvent } from 'react'
import BudgetSlider from '../components/BudgetSlider'
import { CityPicker, DistrictPicker } from '../components/CatalogPicker'
import GroupRulesEditor from '../components/GroupRules'
import { newId } from '../data/actions'
import { cityById, findCityByName } from '../data/catalogs'
import { me } from '../data/demo'
import { emptyGroupRules } from '../data/groupRules'
import type { Group } from '../types/demo'

export default function GroupForm({ group, onSave }: { group?: Group; onSave: (group: Group) => void }) {
  const [cityId, setCityId] = useState(group?.cityId ?? findCityByName(group?.city ?? '')?.id)
  const [legacyCity, setLegacyCity] = useState(group?.city ?? '')
  const city = cityById.get(cityId ?? '')
  const [budget, setBudget] = useState(group?.budget ?? 0)
  const [districts, setDistricts] = useState(group?.districts ?? [])
  const [rules, setRules] = useState(group?.rules ?? emptyGroupRules)
  const [invalid, setInvalid] = useState(false)
  const minimum = Math.max(2, group?.members.length ?? 0)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const value = (name: string) => String(fields.get(name) ?? '').trim()
    const capacity = Number(value('capacity'))
    if (!value('name') || (!city && !legacyCity) || !budget || capacity < minimum || capacity > 12) {
      setInvalid(true)
      return
    }
    onSave({
      id: group?.id ?? newId(), owner: me, members: group?.members ?? [me], memberColors: group?.memberColors ?? {},
      name: value('name'), city: city?.name ?? legacyCity, cityId, districts, description: value('description'), rules,
      wishes: group?.wishes, budget, capacity, seeking: fields.has('seeking'),
    })
  }

  return <form className="stack group-form" onSubmit={submit}>
    <label className="field">Назва групи<input name="name" required defaultValue={group?.name} maxLength={45} /></label>
    <CityPicker label="Місто групи" value={cityId} onChange={(value) => {
      setCityId(value?.id)
      setLegacyCity('')
      setDistricts([])
    }} />
    {!city && legacyCity && <p className="muted">Раніше збережене місто: {legacyCity}</p>}
    <BudgetSlider label="Бюджет на одну людину" value={budget} onChange={setBudget} optional={false} />
    <label className="field">Максимальна кількість учасників
      <select aria-label="Максимальна кількість учасників" name="capacity" required defaultValue={group?.capacity ?? ''}>
        <option value="">Обери кількість</option>
        {Array.from({ length: 13 - minimum }, (_, index) => minimum + index).map((size) =>
          <option key={size} value={size}>{size}</option>)}
      </select>
    </label>
    <label className="field">Короткий опис <span className="muted">Необов’язково</span>
      <textarea name="description" rows={3} defaultValue={group?.description} maxLength={350} />
    </label>
    <DistrictPicker city={city} values={districts} onChange={setDistricts} label="Бажані райони · необов’язково" />
    <GroupRulesEditor rules={rules} onChange={setRules} />
    <label className="toggle-field"><input type="checkbox" name="seeking" defaultChecked={group?.seeking ?? true} />Шукаємо учасників</label>
    {invalid && <p role="alert" className="conflict">Вкажи назву, місто, бюджет і максимальну кількість учасників.</p>}
    <footer className="modal-actions"><button type="submit" className="button button--primary">
      {group ? 'Зберегти зміни' : 'Створити групу'}
    </button></footer>
  </form>
}
