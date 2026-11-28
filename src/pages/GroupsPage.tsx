import { useState, type FormEvent } from 'react'
import { FilterBar, Modal, Segments } from '../components/Controls'
import GroupCard, { GroupAvatars, Seats } from '../components/GroupCard'
import { BackLink, Wordmark } from '../components/Navigation'
import { Avatar, FitDetails } from '../components/Student'
import { getGroupCompatibility } from '../data/compatibility'
import { me, money, personName, studentById } from '../data/demo'
import { newId } from '../data/actions'
import { cityById, findCityByName } from '../data/catalogs'
import BudgetSlider from '../components/BudgetSlider'
import { CityPicker, DistrictPicker } from '../components/CatalogPicker'
import type { ApplicationStatus, DemoState, Group } from '../types/demo'

const tabs = [{ value: 'all', label: 'Каталог' }, { value: 'mine', label: 'Мої групи' }, { value: 'applications', label: 'Мої заявки' }] as const
const statuses: Record<ApplicationStatus, string> = { pending: 'На розгляді', accepted: 'Прийнято', rejected: 'Відхилено', canceled: 'Скасовано' }

function GroupForm({ group, defaultCityId, onSave }: { group?: Group; defaultCityId?: string; onSave: (group: Group) => void }) {
  const [cityId, setCityId] = useState(group ? group.cityId ?? findCityByName(group.city)?.id : defaultCityId)
  const [legacyCity, setLegacyCity] = useState(group?.city ?? '')
  const city = cityById.get(cityId ?? '')
  const [budget, setBudget] = useState(group?.budget ?? 0)
  const [districts, setDistricts] = useState(group?.districts ?? [])
  const [invalid, setInvalid] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const value = (name: string) => String(fields.get(name) ?? '').trim()
    if (!value('name') || (!city && !legacyCity) || !value('description') || !value('rules') || !budget) {
      setInvalid(true)
      return
    }
    onSave({
      id: group?.id ?? newId(), owner: me, members: group?.members ?? [me], name: value('name'),
      city: city?.name ?? legacyCity, cityId, districts, description: value('description'), rules: value('rules'), wishes: value('wishes'),
      budget, capacity: Number(value('capacity')), seeking: fields.has('seeking'),
    })
  }

  return <form className="stack group-form" onSubmit={submit}>
    <label className="field">Назва<input name="name" required defaultValue={group?.name} maxLength={45} /></label>
    <label className="field">Короткий опис<textarea name="description" required rows={3} defaultValue={group?.description} maxLength={350} /></label>
    <CityPicker label="Місто групи" value={cityId} onChange={(value) => {
      setCityId(value?.id)
      setLegacyCity('')
      setDistricts([])
    }} />
    {!city && legacyCity && <p className="muted">Раніше збережене місто: {legacyCity}</p>}
    <DistrictPicker city={city} values={districts} onChange={setDistricts} />
    <BudgetSlider label="Бюджет на одну людину" value={budget} onChange={setBudget} optional={false} />
    <label className="field">Максимум учасників
      <input type="number" name="capacity" min={Math.max(2, group?.members.length ?? 0)} max="12" required defaultValue={group?.capacity ?? 3} />
    </label>
    <label className="field">Побутові правила<textarea name="rules" required rows={2} defaultValue={group?.rules} maxLength={350} /></label>
    <label className="field">Кого шукаєте<textarea name="wishes" rows={2} defaultValue={group?.wishes} maxLength={350} /></label>
    <label className="toggle-field"><input type="checkbox" name="seeking" defaultChecked={group?.seeking ?? true} />Шукаємо учасників</label>
    {invalid && <p role="alert" className="conflict">Заповни назву, місто, бюджет, опис і побутові правила.</p>}
    <button type="submit" className="button button--primary">{group ? 'Зберегти зміни' : 'Створити групу'}</button>
  </form>
}

export default function GroupsPage({ state, onSave }: { state: DemoState; onSave: (group: Group) => void }) {
  const [tab, setTab] = useState<typeof tabs[number]['value']>('all')
  const [city, setCity] = useState('')
  const [query, setQuery] = useState('')
  const [create, setCreate] = useState(false)
  const myApplications = state.applications.filter((app) => app.studentId === me)
  const list = state.groups.filter((group) => tab === 'mine' ? group.members.includes(me) : (!city || city === group.city) &&
    [group.name, group.city, group.description].join(' ').toLocaleLowerCase('uk').includes(query.trim().toLocaleLowerCase('uk')))

  return <main className="screen detail-page stack">
    <header className="panel-heading"><Wordmark /><button type="button" className="chip chip--active" onClick={() => setCreate(true)}>Створити групу</button></header>
    <h1 className="page-title">Групи</h1>
    <Segments label="Розділи груп" items={tabs} value={tab} onChange={setTab} />
    {tab === 'all' && <FilterBar queryLabel="Пошук груп" cityLabel="Місто групи" placeholder="Назва або опис"
      choices={Array.from(new Set(state.groups.map((group) => group.city))).sort()} query={query} city={city} onQuery={setQuery} onCity={setCity} />}
    {tab === 'applications' ? <div className="stack">
      {!myApplications.length && <p className="empty-state">Тут з’являться твої заявки.</p>}
      {myApplications.map((item) => {
        const group = state.groups.find(({ id }) => id === item.groupId)
        return group && <a href={`#groups/${group.id}`} key={group.id} className="panel panel-heading"><strong>{group.name}</strong><span className="tag">{statuses[item.status]}</span></a>
      })}
    </div> : <>
      {!list.length && <p className="empty-state">У цьому розділі поки немає груп.</p>}
      <div className="card-list">{list.map((group) => <GroupCard key={group.id} group={group} profile={state.profile} />)}</div>
    </>}
    {create && <Modal title="Створити групу" onClose={() => setCreate(false)}>
      <GroupForm defaultCityId={state.profile.targetCityId} onSave={onSave} />
    </Modal>}
  </main>
}

export function GroupPage({ state, group, onSave, onApply, onDecide, onRemove }: {
  state: DemoState; group: Group; onSave: (group: Group) => void; onApply: () => void;
  onDecide: (id: string, status: 'accepted' | 'rejected' | 'canceled') => void; onRemove: (id: string) => void
}) {
  const [edit, setEdit] = useState(false)
  const [remove, setRemove] = useState<string | null>(null)
  const owner = group.owner === me
  const member = group.members.includes(me)
  const full = group.members.length >= group.capacity
  const myApplication = state.applications.find((item) => item.groupId === group.id && item.studentId === me)
  const applications = state.applications.filter((item) => item.groupId === group.id && item.studentId !== me && !state.blocked.includes(item.studentId))

  return <main className="screen detail-page stack">
    <BackLink href="#groups" circle />
    <section className="panel group-cover">
      <GroupAvatars group={group} profile={state.profile} />
      <h1 className="page-title">{group.name}</h1>
      <p className="muted">{[group.city, ...group.districts].join(' · ')}</p>
      <div className="item-tags"><span className="tag"><Seats group={group} /></span><span className="tag">{money(group.budget)} / особу</span>
        <span className="tag">{group.seeking && !full ? 'Шукає учасників' : full ? 'Усі місця зайнято' : 'Пошук призупинено'}</span></div>
      <p>{group.description}</p>
    </section>
    {member && <a href={`#chat/group/${group.id}`} className="button button--primary">Відкрити груповий чат</a>}
    {owner && <button type="button" className="button button--secondary" onClick={() => setEdit(true)}>Редагувати групу</button>}
    {myApplication && <section className="panel stack">
      <h2>Моя заявка · {statuses[myApplication.status]}</h2>
      {myApplication.status === 'pending' && <div className="item-tags">
        <button className="chip" type="button" onClick={() => onDecide(me, 'canceled')}>Скасувати заявку</button>
        <button className="chip chip--active" type="button" disabled={full || !group.seeking} onClick={() => onDecide(me, 'accepted')}>Симулювати прийняття</button>
      </div>}
    </section>}
    {!member && group.seeking && !full && myApplication?.status !== 'pending' &&
      <button type="button" className="button button--primary" onClick={onApply}>Подати заявку</button>}
    <section className="panel"><h2>Побутові правила</h2><p>{group.rules}</p>
      {group.wishes && <><h2>Кого шукають</h2><p>{group.wishes}</p></>}
    </section>
    {!member && <FitDetails fit={getGroupCompatibility(state.profile, group)} />}
    <section className="panel stack">
      <h2>Учасники</h2>
      {group.members.map((id) => {
        const student = studentById(id)
        return <div className="panel-heading" key={id}>
          {student && !state.blocked.includes(id)
            ? <a className="name-link" href={`#student/${id}/group/${group.id}`}><Avatar profile={student} /><strong>{student.name}</strong></a>
            : <span>{personName(id, state.profile)}{id === me && ' (ти)'}</span>}
          {id === group.owner && <span className="tag">Адміністратор</span>}
          {owner && id !== me && <button type="button" className="chip danger" onClick={() => setRemove(id)}>Видалити</button>}
        </div>
      })}
    </section>
    {owner && <section className="panel stack"><h2>Заявки до групи</h2>
      {!applications.length && <p className="muted">Поки немає заявок.</p>}
      {applications.map((item) => <article className="request-row" key={item.studentId}>
        <a className="name-link" href={`#student/${item.studentId}/group/${group.id}`}>{personName(item.studentId, state.profile)}</a>
        {item.status === 'pending' ? <div className="item-tags">
          <button type="button" className="chip chip--active" disabled={full || !group.seeking} onClick={() => onDecide(item.studentId, 'accepted')}>Прийняти</button>
          <button type="button" className="chip" onClick={() => onDecide(item.studentId, 'rejected')}>Відхилити</button>
        </div> : <span className="tag">{statuses[item.status]}</span>}
      </article>)}
    </section>}
    {edit && <Modal title="Налаштування групи" onClose={() => setEdit(false)}>
      <GroupForm group={group} onSave={(next) => { onSave(next); setEdit(false) }} />
    </Modal>}
    {remove && <Modal title="Видалити учасника?" onClose={() => setRemove(null)}>
      <p>{personName(remove, state.profile)} втратить доступ до групового чату.</p>
      <div className="dialog-actions"><button type="button" className="button button--secondary" onClick={() => setRemove(null)}>Скасувати</button>
        <button type="button" className="button button--primary" onClick={() => { onRemove(remove); setRemove(null) }}>Видалити</button></div>
    </Modal>}
  </main>
}
