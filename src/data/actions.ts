import type { DemoState, Group } from '../types/demo'
import { groupKey, me, newApplication, studentById, students } from './demo'

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
export const toggle = <T,>(values: T[], value: T) => values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
export const add = <T,>(values: T[], value: T) => values.includes(value) ? values : [...values, value]

export function knock(state: DemoState, id: string) {
  const student = studentById(id)
  if (!student || state.blocked.includes(id) || student.hidden) return state
  const mutual = student.responds || (student.knockedFirst && !state.dismissed.includes(id))
  return { ...state, outgoing: add(state.outgoing, id), matches: mutual ? add(state.matches, id) : state.matches }
}

export function upsertGroup(state: DemoState, group: Group) {
  const previous = state.groups.find(({ id }) => id === group.id)
  if (previous && previous.owner !== me) return state
  const members = previous?.members ?? [me]
  if (group.capacity < members.length || group.capacity < 2 || group.capacity > 12 || group.budget <= 0) return state
  const saved = { ...group, owner: me, members }
  if (previous) return { ...state, groups: state.groups.map((item) => item.id === group.id ? saved : item) }

  const applicants = students.filter((student) => student.status === 'active' &&
    (student.targetCityId && group.cityId ? student.targetCityId === group.cityId :
      student.targetCity.toLocaleLowerCase('uk') === group.city.toLocaleLowerCase('uk')) && !state.blocked.includes(student.id)).slice(0, 2)
  return {
    ...state, groups: [...state.groups, saved],
    applications: saved.seeking ? [...state.applications, ...applicants.map((student) => newApplication(saved.id, student.id))] : state.applications,
  }
}

export function applyToGroup(state: DemoState, groupId: string) {
  const group = state.groups.find(({ id }) => id === groupId)
  if (!group || !group.seeking || group.members.includes(me) || group.members.length >= group.capacity ||
    state.applications.some((item) => item.groupId === groupId && item.studentId === me && item.status === 'pending')) return state
  return {
    ...state,
    applications: [
      ...state.applications.filter((item) => item.groupId !== groupId || item.studentId !== me),
      newApplication(groupId, me),
    ],
  }
}

export function decideApplication(state: DemoState, groupId: string, id: string, decision: 'accepted' | 'rejected' | 'canceled') {
  const group = state.groups.find((item) => item.id === groupId)
  const application = state.applications.find((item) => item.groupId === groupId && item.studentId === id && item.status === 'pending')
  if (!group || !application || (id !== me && group.owner !== me) || (id === me && decision === 'rejected')) return state
  if (decision === 'accepted' && (!group.seeking || group.members.length >= group.capacity || state.blocked.includes(id))) return state
  const groups = decision === 'accepted' ? state.groups.map((item) => item.id === groupId ?
    { ...item, members: add(item.members, id) } : item) : state.groups
  return {
    ...state, groups,
    applications: state.applications.map((item) => item === application ? { ...item, status: decision } : item),
    unread: decision === 'accepted' && id === me ? add(state.unread, groupKey(groupId)) : state.unread,
  }
}

export function removeMember(state: DemoState, groupId: string, id: string) {
  const group = state.groups.find((item) => item.id === groupId)
  if (!group || group.owner !== me || id === me) return state
  return {
    ...state, groups: state.groups.map((item) => item === group ? { ...item, members: item.members.filter((member) => member !== id) } : item),
    applications: state.applications.filter((item) => item.groupId !== groupId || item.studentId !== id),
  }
}
