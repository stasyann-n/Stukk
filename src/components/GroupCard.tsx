import { memberAccent } from '../data/groupColors'
import { Avatar, Score } from './Student'
import { GroupRuleTags } from './GroupRules'
import { visibleRules } from '../data/groupRules'
import { getGroupCompatibility } from '../data/compatibility'
import { me, money, studentById } from '../data/demo'
import type { Group, StudentProfile } from '../types/demo'

export function GroupAvatars({ group, profile, compact = false }: { group: Group; profile: StudentProfile; compact?: boolean }) {
  const limit = compact ? 2 : 5
  const members = group.members.flatMap((id) => {
    const person = id === me ? profile : studentById(id)
    return person ? [{ id, person }] : []
  })
  return <div className="group-avatars" aria-hidden="true">
    {members.slice(0, limit).map(({ id, person }) => <Avatar key={id} profile={person} accent={memberAccent(group, id)} />)}
    {!compact && members.length > limit && <span className="tag">+{members.length - limit}</span>}
  </div>
}

export function Seats({ group }: { group: Group }) {
  return <span>{group.members.length}/{group.capacity} · вільно {group.capacity - group.members.length}</span>
}

export default function GroupCard({ group, profile }: { group: Group; profile: StudentProfile }) {
  return <article className="group-card panel">
    <a href={`#groups/${group.id}`}>
      <div className="group-card__top">
        <GroupAvatars profile={profile} group={group} />
        <Score fit={getGroupCompatibility(profile, group)} />
      </div>
      <h2>{group.name}</h2>
      <p className="muted">{[group.city, ...group.districts].join(' · ')}</p>
      {group.description && <p>{group.description}</p>}
      {visibleRules(group.rules).length > 0 && <GroupRuleTags rules={group.rules} />}
      <footer><span className="tag"><Seats group={group} /></span><span className="tag">{money(group.budget)} / особу</span>
        <span className="tag">{group.members.length >= group.capacity ? 'Усі місця зайнято' : group.seeking ? 'Шукає учасників' : 'Пошук призупинено'}</span></footer>
    </a>
  </article>
}
