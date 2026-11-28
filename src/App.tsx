import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { BottomNav } from './components/Navigation'
import { add, applyToGroup, decideApplication, knock, leaveGroup, newId, removeMember, setGroupColor, toggle, upsertGroup } from './data/actions'
import { demoProfile, freshDemo, groupKey, me, personalKey, sampleDemo, studentById } from './data/demo'
import { readDemo, saveDemo } from './data/storage'
import ChatPage, { ChatsPage } from './pages/ChatPage'
import DoorsPage from './pages/DoorsPage'
import GroupsPage, { GroupPage } from './pages/GroupsPage'
import HomePage from './pages/HomePage'
import ProfilePage, { OwnProfilePage } from './pages/ProfilePage'
import RulesPage, { FinishedPage } from './pages/RulesPage'
import type { Group, StudentProfile } from './types/demo'

const readRoute = () => window.location.hash.slice(1)
const go = (route: string) => { window.location.hash = route }

export default function App() {
  const [route, setRoute] = useState(readRoute)
  const [state, setState] = useState(readDemo)
  const [colorPromptId, setColorPromptId] = useState<string>()
  const [page, id, section, parent] = route.split('/')
  const { profile } = state

  useEffect(() => {
    function navigate() {
      setRoute(readRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => { saveDemo(state) }, [state])

  function changeProfile(patch: Partial<StudentProfile>) {
    setState((current) => ({ ...current, profile: { ...current.profile, ...patch } }))
  }

  function openDemo() {
    setState((current) => ({ ...current, ...sampleDemo(), profile: demoProfile, completed: true, step: 0 }))
    go('doors')
  }

  function finishProfile() {
    setState((current) => ({ ...current, step: 0, completed: true, profile: { ...current.profile, name: current.profile.name.trim() } }))
    go(id === 'edit' ? 'me' : 'ready')
  }

  function onKnock(studentId: string) {
    const next = knock(state, studentId)
    if (next === state) return
    setState((current) => knock(current, studentId))
    if (next.matches.includes(studentId)) go(`chat/person/${studentId}`)
  }

  function onSave(studentId: string) {
    setState((current) => ({ ...current, saved: toggle(current.saved, studentId) }))
  }

  function onSaveGroup(group: Group) {
    if (upsertGroup(state, group) === state) return
    if (!state.groups.some(({ id }) => id === group.id)) setColorPromptId(group.id)
    setState((current) => upsertGroup(current, group))
    go(`groups/${group.id}`)
  }

  const onRead = useCallback((key: string) => {
    setState((current) => ({ ...current, unread: current.unread.filter((item) => item !== key) }))
  }, [])

  function onSend(key: string, text: string) {
    const message = { id: newId(), author: me, text, createdAt: Date.now() }
    setState((current) => ({
      ...current, messages: { ...current.messages, [key]: [...(current.messages[key] ?? []), message] },
    }))
  }

  let content: ReactNode
  let active: string | undefined

  if (page === 'rules' || (!state.completed && page && page !== 'home' && page !== 'me')) {
    const editing = id === 'edit' && state.completed
    content = <RulesPage profile={profile} step={state.step} editing={editing} onChange={changeProfile}
      onStep={(step) => setState((current) => ({ ...current, step }))}
      onFinish={finishProfile} />
  } else {
    switch (page) {
      case 'ready':
        content = <FinishedPage />
        break
      case 'doors':
        active = 'doors'
        content = <DoorsPage state={state} tab={id === 'catalog' || id === 'saved' ? id : 'recommended'} requests={id === 'requests'}
          onKnock={onKnock} onSave={onSave}
          onSkip={(studentId) => setState((current) => ({ ...current, skipped: add(current.skipped, studentId) }))}
          onResetSkips={() => setState((current) => ({ ...current, skipped: [] }))}
          onDismiss={(studentId) => setState((current) => ({ ...current, dismissed: add(current.dismissed, studentId) }))} />
        break
      case 'profile':
      case 'student': {
        const student = id && !state.blocked.includes(id) ? studentById(id) : undefined
        const back = section === 'chat' ? `#chat/person/${id}` : section === 'group' ? `#groups/${parent}`
          : section === 'catalog' || section === 'saved' || section === 'requests' ? `#doors/${section}` : '#doors'
        content = student ? <ProfilePage key={student.id} student={student} state={state} back={back}
          onKnock={() => onKnock(student.id)} onSave={() => onSave(student.id)}
          onBlock={() => {
            setState((current) => ({ ...current, blocked: add(current.blocked, student.id) }))
            go('doors')
          }}
          onReport={(reason) => setState((current) => ({ ...current, reported: { ...current.reported, [student.id]: reason } }))} />
          : <main className="screen detail-page stack"><h1>Профіль недоступний</h1><a className="button button--primary" href="#doors">До пошуку</a></main>
        break
      }
      case 'groups': {
        const group = state.groups.find((item) => item.id === id)
        active = 'groups'
        content = group ? <GroupPage key={group.id} state={state} group={group} onSave={onSaveGroup}
          onApply={() => setState((current) => applyToGroup(current, group.id))}
          onDecide={(studentId, decision) => {
            if (studentId === me && decision === 'accepted' && decideApplication(state, group.id, studentId, decision) !== state) {
              setColorPromptId(group.id)
            }
            setState((current) => decideApplication(current, group.id, studentId, decision))
          }}
          onRemove={(studentId) => setState((current) => removeMember(current, group.id, studentId))}
          onLeave={() => setState((current) => leaveGroup(current, group.id))}
          promptColor={colorPromptId === group.id}
          onColor={(color) => {
            setState((current) => setGroupColor(current, group.id, color))
            setColorPromptId(undefined)
          }} />
          : <GroupsPage state={state} onSave={onSaveGroup} />
        break
      }
      case 'chat': {
        const group = id === 'group' ? state.groups.find((item) => item.id === section && item.members.includes(me)) : undefined
        const person = id === 'person' ? section : id
        const student = person && state.matches.includes(person) && !state.blocked.includes(person) ? studentById(person) : undefined
        const key = group ? groupKey(group.id) : student ? personalKey(student.id) : undefined
        if (key) {
          content = <ChatPage key={key} state={state} student={student} group={group} threadKey={key}
            onRead={onRead} onSend={(message) => onSend(key, message)} />
        } else {
          active = 'chat'
          content = <ChatsPage state={state} />
        }
        break
      }
      case 'me':
        active = 'me'
        content = <OwnProfilePage state={state} onChange={changeProfile} onVerify={() => changeProfile({ verified: true })}
          onUnblock={(studentId) => setState((current) => ({ ...current, blocked: current.blocked.filter((item) => item !== studentId) }))}
          onReset={() => { setState(freshDemo()); setColorPromptId(undefined); go('home') }} />
        break
      default:
        content = <HomePage hasProfile={state.completed} hasDraft={Boolean(profile.name || profile.age || state.step)} onDemo={openDemo} />
    }
  }

  return <div className="app">{content}{active && <BottomNav active={active} avatarReminder={!profile.avatar} />}</div>
}
