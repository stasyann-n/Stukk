import { useState } from 'react'
import { FilterBar, Modal, Segments } from '../components/Controls'
import GroupCard, { GroupAvatars, Seats } from '../components/GroupCard'
import { BackLink, Wordmark } from '../components/Navigation'
import { Avatar, FitDetails } from '../components/Student'
import { getGroupCompatibility } from '../data/compatibility'
import { me, money, personName, studentById } from '../data/demo'
import GroupForm from './GroupForm'
import GroupColorPicker from '../components/GroupColorPicker'
import { GroupRuleTags } from '../components/GroupRules'
import { groupColors, memberAccent, type GroupColor } from '../data/groupColors'
import { visibleRules } from '../data/groupRules'
import type { ApplicationStatus, DemoState, Group } from '../types/demo'

const tabs = [{ value: 'all', label: 'Каталог' }, { value: 'mine', label: 'Мої групи' }, { value: 'applications', label: 'Мої заявки' }] as const
const statuses: Record<ApplicationStatus, string> = { pending: 'На розгляді', accepted: 'Прийнято', rejected: 'Відхилено', canceled: 'Скасовано' }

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
      <GroupForm onSave={onSave} />
    </Modal>}
  </main>
}

export function GroupPage({ state, group, onSave, onApply, onDecide, onRemove, onLeave, promptColor, onColor }: {
  state: DemoState; group: Group; onSave: (group: Group) => void; onApply: () => void;
  onDecide: (id: string, status: 'accepted' | 'rejected' | 'canceled') => void; onRemove: (id: string) => void
  onLeave: () => void; promptColor: boolean; onColor: (color?: GroupColor) => void
}) {
  const [edit, setEdit] = useState(false)
  const [remove, setRemove] = useState<string | null>(null)
  const [leave, setLeave] = useState(false)
  const [editColor, setEditColor] = useState(false)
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
      {group.description && <p>{group.description}</p>}
    </section>
    {member && <a href={`#chat/group/${group.id}`} className="button button--primary">Відкрити груповий чат</a>}
    {owner && <button type="button" className="button button--secondary" onClick={() => setEdit(true)}>Редагувати групу</button>}
    {member && <section className="panel group-color-settings">
      <div><h2>Твій колір у групі</h2><p className="muted">{group.memberColors[me] ? groupColors[group.memberColors[me]].name : 'Ще не вибрано'}</p></div>
      <button type="button" className="chip" onClick={() => setEditColor(true)}>{group.memberColors[me] ? 'Змінити колір' : 'Обрати колір'}</button>
    </section>}
    {myApplication && <section className="panel stack">
      <h2>Моя заявка · {statuses[myApplication.status]}</h2>
      {myApplication.status === 'pending' && <div className="item-tags">
        <button className="chip" type="button" onClick={() => onDecide(me, 'canceled')}>Скасувати заявку</button>
        <button className="chip chip--active" type="button" disabled={full || !group.seeking} onClick={() => onDecide(me, 'accepted')}>Симулювати прийняття</button>
      </div>}
    </section>}
    {!member && group.seeking && !full && myApplication?.status !== 'pending' &&
      <button type="button" className="button button--primary" onClick={onApply}>Подати заявку</button>}
    {visibleRules(group.rules).length > 0 && <section className="panel">
      <h2>Побутові правила</h2><GroupRuleTags rules={group.rules} />
    </section>}
    {group.wishes && <section className="panel"><h2>Побажання групи</h2><p>{group.wishes}</p></section>}
    {!member && <FitDetails fit={getGroupCompatibility(state.profile, group)} />}
    <section className="panel stack">
      <h2>Учасники</h2>
      {group.members.map((id) => {
        const student = studentById(id)
        const color = group.memberColors[id]
        const profile = id === me ? state.profile : student
        const identity = <>{profile && <Avatar profile={profile} accent={memberAccent(group, id)} />}
          <span><strong>{personName(id, state.profile)}{id === me && ' (ти)'}</strong>
            {color && <span className="group-member__color muted">{groupColors[color].name}</span>}
          </span></>
        return <div className="panel-heading group-member" key={id}>
          {student && !state.blocked.includes(id)
            ? <a className="name-link" href={`#student/${id}/group/${group.id}`}>{identity}</a>
            : <span className="name-link">{identity}</span>}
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
    {member && !owner && <button type="button" className="chip danger" onClick={() => setLeave(true)}>Вийти з групи</button>}
    {member && (promptColor || editColor) && <GroupColorPicker colors={group.memberColors} memberId={me} profile={state.profile}
      welcome={promptColor} onClose={() => setEditColor(false)} onSave={(color) => {
        onColor(color)
        setEditColor(false)
      }} />}
    {leave && <Modal title="Вийти з групи?" onClose={() => setLeave(false)}>
      <p>Твій колір звільниться, а доступ до групового чату закриється.</p>
      <div className="dialog-actions"><button type="button" className="button button--secondary" onClick={() => setLeave(false)}>Скасувати</button>
        <button type="button" className="button button--primary" onClick={() => { onLeave(); setLeave(false) }}>Вийти</button></div>
    </Modal>}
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
