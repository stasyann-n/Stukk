import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { BottomNav } from './components/Navigation'
import { accountProfilePatch, accountStudentProfile } from './data/account-profile'
import { add, applyToGroup, decideApplication, knock, leaveGroup, newId, removeMember, setGroupColor, toggle, upsertGroup } from './data/actions'
import { signOut } from './data/auth'
import { demoProfile, freshDemo, groupKey, me, personalKey, sampleDemo, studentById } from './data/demo'
import { getProfile, hasRequiredProfileFields, updateProfile } from './data/profiles'
import { readDemo, saveDemo } from './data/storage'
import MutualKnockDialog from './components/MutualKnockDialog'
import type { MutualKnock } from './data/mutual-knock'
import AuthPage, { AuthLinkPage } from './pages/AuthPage'
import ChatPage, { ChatsPage } from './pages/ChatPage'
import DirectChats from './pages/DirectChats'
import AccountDoors from './pages/AccountDoors'
import DoorsPage, { initialDoorFilters } from './pages/DoorsPage'
import GroupsPage, { GroupPage } from './pages/GroupsPage'
import HomePage from './pages/HomePage'
import ProfilePage, { OwnProfilePage } from './pages/ProfilePage'
import RulesPage, { FinishedPage } from './pages/RulesPage'
import type { CurrentUser, ProfilePatch } from './types/api'
import type { Group, StudentProfile } from './types/demo'
import type { Profile } from './types/profile'
import { useAccountSession } from './useAccountSession'
import { DiscoveryContext, useDiscovery } from './useDiscovery'

const readRoute = () => window.location.hash.slice(1)
const go = (route: string) => { window.location.hash = route }

export default function App() {
  const path = window.location.pathname
  if (path === '/auth/callback' || path === '/auth/callback/') return <AuthLinkPage recovery={false} />
  if (path === '/reset-password' || path === '/reset-password/') return <AuthLinkPage recovery />
  return <SessionWorkspace />
}

function SessionWorkspace() {
  const { user, checking, sessionError, acceptUser } = useAccountSession()
  if (user) {
    return <AccountWorkspace key={user.id} user={user} onSignedOut={() => { acceptUser(null); go('home') }} />
  }

  return <Workspace checking={checking} sessionError={sessionError} onSignedIn={(user) => { acceptUser(user); go('me') }} />
}

type AccountControls = {
  user: CurrentUser
  profile: Profile
  onSaved: (profile: Profile) => void
  onSignOut: () => void
  signingOut: boolean
  signOutError: string
}

function AccountWorkspace({ user, onSignedOut }: { user: CurrentUser; onSignedOut: () => void }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loadError, setLoadError] = useState('')
  const [signOutError, setSignOutError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [attempt, setAttempt] = useState(0)
  // A sign-out started by this workspace must not navigate after another account takes over.
  const mounted = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void getProfile({ signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return
      if (!result.ok) setLoadError(result.error.message)
      else if (result.data.id === user.id) setProfile(result.data)
      else setLoadError('Акаунт змінився. Увійди ще раз і повтори.')
    })
    return () => controller.abort()
  }, [user.id, attempt])

  async function leaveAccount() {
    if (signingOut) return
    setSigningOut(true)
    setSignOutError('')
    const result = await signOut()
    if (!mounted.current) return
    if (result.ok) onSignedOut()
    else {
      setSignOutError(result.error.message)
      setSigningOut(false)
    }
  }

  if (!profile) {
    return <main className="screen detail-page stack">
      <h1>Твій профіль</h1>
      {loadError ? <>
        <p className="conflict" role="alert">{loadError}</p>
        <button type="button" className="button button--primary" onClick={() => {
          setLoadError('')
          setAttempt((current) => current + 1)
        }}>Спробувати ще раз</button>
      </> : <p role="status">Завантажуємо профіль…</p>}
      {signOutError && <p className="conflict" role="alert">{signOutError}</p>}
      <button type="button" className="button button--secondary" onClick={leaveAccount} disabled={signingOut}>Вийти з акаунта</button>
    </main>
  }

  return <Workspace account={{ user, profile, onSaved: setProfile, onSignOut: leaveAccount, signingOut, signOutError }} />
}

function Workspace({ account, checking, sessionError, onSignedIn }: {
  account?: AccountControls
  checking?: boolean
  sessionError?: string
  onSignedIn?: (user: CurrentUser) => void
}) {
  const [route, setRoute] = useState(readRoute)
  const [storedState, setState] = useState(() => readDemo(account?.user.id))
  const [selectedIds, setComparisonIds] = useState<string[]>([])
  const [doorFilters, setDoorFilters] = useState(initialDoorFilters)
  const [match, setMatch] = useState<MutualKnock>()
  const comparisonIds = selectedIds.filter((id) => storedState.saved.includes(id))
  const userId = account?.user.id
  const discovery = useDiscovery(account?.profile.onboarding_completed ? userId : undefined, storedState.profile)
  const localState = { ...storedState, profile: discovery.profile }
  const [profileDraft, setProfileDraft] = useState<ProfilePatch>({})
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileNotice, setProfileNotice] = useState('')
  const [colorPromptId, setColorPromptId] = useState<string>()
  const [page, id, section, parent] = route.split('/')
  const state = account ? {
    ...localState,
    profile: accountStudentProfile(localState.profile, account.profile, profileDraft),
    completed: account.profile.onboarding_completed,
  } : localState
  const { profile } = state
  const mounted = useRef(false)

  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    function navigate() {
      const destination = readRoute()
      setMatch(undefined)
      if (destination === 'home' || !destination) setDoorFilters(initialDoorFilters)
      setRoute(destination)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => { saveDemo(storedState, userId) }, [storedState, userId])

  function changeProfile(patch: Partial<StudentProfile>) {
    if (account) {
      if (patch.avatar && discovery.ready) void discovery.save({ avatar: patch.avatar })
      setProfileDraft((current) => ({ ...current, ...accountProfilePatch(patch) }))
      setProfileError('')
      setProfileNotice('')
    }
    setState((current) => ({ ...current, profile: { ...current.profile, ...patch } }))
  }

  function openDemo() {
    setState((current) => ({ ...current, ...sampleDemo(), profile: demoProfile, completed: true, step: 0 }))
    go('doors')
  }

  function leaveQuestionnaire() {
    if (id === 'edit' && section === 'compare' && comparisonIds.length) go('doors/saved/compare')
    else go(id === 'edit' ? 'me' : 'ready')
  }

  function finishProfile() {
    if (account) {
      void saveAccountProfile(true)
      return
    }
    setState((current) => ({ ...current, step: 0, completed: true, profile: { ...current.profile, name: current.profile.name.trim() } }))
    leaveQuestionnaire()
  }

  async function saveAccountProfile(complete: boolean) {
    if (!account || profileBusy) return
    const patch: ProfilePatch = { ...profileDraft }
    const completingDraft = complete && !account.profile.onboarding_completed
    if (completingDraft && !hasRequiredProfileFields({ ...account.profile, ...patch })) {
      setProfileError('Заповни ім’я, університет, місто навчання та місто пошуку житла.')
      return
    }
    if (completingDraft) patch.onboarding_completed = true
    if (Object.keys(patch).length) {
      setProfileBusy(true)
      setProfileError('')
      setProfileNotice('')
      const result = await updateProfile(patch, { expectedUser: account.user })
      if (!mounted.current) return
      setProfileBusy(false)
      if (!result.ok) {
        setProfileError(result.error.message)
        return
      }
      account.onSaved(result.data)
      setProfileDraft({})
    }
    if (complete) {
      setState((current) => ({ ...current, step: 0 }))
      if (readRoute() === route) leaveQuestionnaire()
    } else {
      setProfileNotice('Зміни збережено.')
    }
  }

  function onKnock(studentId: string) {
    if (match) return
    if (state.matches.includes(studentId)) return go(`chat/person/${studentId}`)
    const next = knock(state, studentId)
    if (next === state) return
    setState((current) => knock(current, studentId))
    const student = studentById(studentId)
    if (student && next.matches.includes(studentId)) setMatch({ kind: 'demo', student })
  }

  function continueSearch() {
    if (page === 'doors' && id !== 'requests') return setMatch(undefined)
    if (section === 'catalog' || section === 'saved') return go(`doors/${section}`)
    go(userId && match?.kind === 'demo' ? 'doors/recommended' : 'doors')
  }

  function onSave(studentId: string) {
    setComparisonIds((ids) => ids.filter((id) => id !== studentId))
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

  if (page === 'auth' && onSignedIn) {
    const mode = id === 'sign-up' || id === 'recover' ? id : 'sign-in'
    content = <AuthPage key={mode} mode={mode} onSignedIn={onSignedIn} />
  } else if (page === 'rules' || (!state.completed && page && page !== 'home' && page !== 'me' && page !== 'auth')) {
    const editing = id === 'edit' && state.completed
    content = <RulesPage profile={profile} step={state.step} editing={editing} onChange={changeProfile}
      onStep={(step) => setState((current) => ({ ...current, step }))}
      onFinish={finishProfile} account={account ? {
        busy: profileBusy, error: profileError, notice: profileNotice, onSave: () => { void saveAccountProfile(false) },
      } : undefined} />
  } else {
    switch (page) {
      case 'ready':
        content = <FinishedPage />
        break
      case 'doors':
        active = 'doors'
        if (userId && (!id || (id === 'requests' && section !== 'demo'))) {
          content = <AccountDoors userId={userId} requests={id === 'requests'}
            onMatch={(student, conversationId) => setMatch({ kind: 'account', student, conversationId })} />
          break
        }
        content = <DoorsPage state={state} accountDemo={Boolean(userId)} tab={id === 'catalog' || id === 'saved' ? id : 'recommended'} requests={id === 'requests'}
          filters={doorFilters} onFilter={setDoorFilters}
          comparing={id === 'saved' && section === 'compare'}
          comparisonIds={comparisonIds} onSelect={setComparisonIds}
          onKnock={onKnock} onSave={onSave}
          onSkip={(studentId) => setState((current) => ({ ...current, skipped: add(current.skipped, studentId) }))}
          onUndoSkip={(studentId) => setState((current) => ({ ...current, skipped: current.skipped.filter((item) => item !== studentId) }))}
          onResetSkips={() => setState((current) => ({ ...current, skipped: [] }))}
          onDismiss={(studentId) => setState((current) => ({ ...current, dismissed: add(current.dismissed, studentId) }))} />
        break
      case 'profile':
      case 'student': {
        const student = id && !state.blocked.includes(id) ? studentById(id) : undefined
        const demoSearch = userId ? '#doors/recommended' : '#doors'
        const demoRequests = userId ? '#doors/requests/demo' : '#doors/requests'
        const back = section === 'chat' ? `#chat/person/${id}` : section === 'group' ? `#groups/${parent}`
          : section === 'catalog' || section === 'saved' ? `#doors/${section}` : section === 'requests' ? demoRequests : demoSearch
        active = section === 'group' ? 'groups' : section === 'chat' ? 'chat' : 'doors'
        content = student ? <ProfilePage key={student.id} student={student} state={state} back={back}
          onKnock={() => onKnock(student.id)} onSave={() => onSave(student.id)}
          onBlock={() => {
            setComparisonIds((ids) => ids.filter((id) => id !== student.id))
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
        if (userId && id === 'direct' && section) {
          content = <DirectChats key={section} userId={userId} thread={{ id: section, profile }} />
          break
        }
        const group = id === 'group' ? state.groups.find((item) => item.id === section && item.members.includes(me)) : undefined
        const person = id === 'person' ? section : id
        const student = person && state.matches.includes(person) && !state.blocked.includes(person) ? studentById(person) : undefined
        const key = group ? groupKey(group.id) : student ? personalKey(student.id) : undefined
        if (key) {
          content = <ChatPage key={key} state={state} student={student} group={group} threadKey={key}
            onRead={onRead} onSend={(message) => onSend(key, message)} />
        } else {
          active = 'chat'
          content = <ChatsPage state={state} userId={userId} />
        }
        break
      }
      case 'me':
        active = 'me'
        content = <OwnProfilePage state={state} onChange={changeProfile} onVerify={() => changeProfile({ verified: true })}
          account={account}
          onUnblock={(studentId) => setState((current) => ({ ...current, blocked: current.blocked.filter((item) => item !== studentId) }))}
          onReset={() => { setState(freshDemo()); setProfileDraft({}); setColorPromptId(undefined); go('home') }} />
        break
      default:
        content = <HomePage hasProfile={state.completed} hasDraft={Boolean(profile.name || profile.age || state.step)}
          onDemo={account ? undefined : openDemo} account={Boolean(account)} checking={checking} sessionError={sessionError} />
    }
    // A newly confirmed knock is an event. Loading saved matches never opens this dialog.
    content = <>{content}{match && <MutualKnockDialog profile={profile} match={match}
      onWrite={go} onContinue={continueSearch} />}</>
    if (userId && state.completed) content = <DiscoveryContext value={discovery}>{content}</DiscoveryContext>
  }

  return <div className="app">{content}{active && <BottomNav active={active} avatarReminder={!profile.avatar} />}</div>
}
