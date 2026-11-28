import { freeNeutralColor, isGroupColor, normalizeMemberColors, occupiedColors, withoutMemberColor, type GroupColor } from './groupColors'
import { isSupportedBudget } from './budget'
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
  const validNewBudget = isSupportedBudget(group.budget)
  const validLegacyBudget = previous && previous.budget > 0 && previous.budget === group.budget
  if (!group.name.trim() || !group.city.trim() || !Number.isInteger(group.capacity) || group.capacity < Math.max(2, members.length) ||
    group.capacity > 12 || (!validNewBudget && !validLegacyBudget)) return state
  const saved = { ...group, owner: me, members, memberColors: previous?.memberColors ?? {} }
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
  const members = add(group.members, id)
  const groups = decision === 'accepted' ? state.groups.map((item) => item === group ?
    { ...item, members, memberColors: normalizeMemberColors(item.id, members, item.memberColors) } : item) : state.groups
  return {
    ...state, groups,
    applications: state.applications.map((item) => item === application ? { ...item, status: decision } : item),
    unread: decision === 'accepted' && id === me ? add(state.unread, groupKey(groupId)) : state.unread,
  }
}

function dropMember(state: DemoState, group: Group, id: string) {
  return {
    ...state,
    groups: state.groups.map((item) => item === group ? {
      ...item, members: item.members.filter((member) => member !== id), memberColors: withoutMemberColor(item.memberColors, id),
    } : item),
    applications: state.applications.filter((item) => item.groupId !== group.id || item.studentId !== id),
    unread: id === me ? state.unread.filter((key) => key !== groupKey(group.id)) : state.unread,
  }
}

export function removeMember(state: DemoState, groupId: string, id: string) {
  const group = state.groups.find((item) => item.id === groupId)
  if (!group || group.owner !== me || id === me || !group.members.includes(id)) return state
  return dropMember(state, group, id)
}

export function leaveGroup(state: DemoState, groupId: string) {
  const group = state.groups.find((item) => item.id === groupId)
  if (!group || group.owner === me || !group.members.includes(me)) return state
  return dropMember(state, group, me)
}

export function setGroupColor(state: DemoState, groupId: string, choice?: GroupColor) {
  const group = state.groups.find((item) => item.id === groupId)
  if (!group?.members.includes(me)) return state
  const occupied = occupiedColors(group.memberColors, me)
  const color = choice ?? group.memberColors[me] ?? freeNeutralColor(occupied)
  if (!isGroupColor(color) || occupied.has(color)) return state
  return {
    ...state,
    groups: state.groups.map((item) => item === group ? { ...item, memberColors: { ...item.memberColors, [me]: color } } : item),
  }
}
