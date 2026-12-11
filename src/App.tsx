import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AuthShell, AuthStatusCard } from './components/AuthControls'
import type { AvatarSavePayload } from './components/AvatarEditor'
import { BottomNav } from './components/Navigation'
import { accountProfilePatch, accountStudentProfile } from './data/account-profile'
import { add, applyToGroup, decideApplication, knock, leaveGroup, newId, removeMember, setGroupColor, toggle, upsertGroup } from './data/actions'
import { signOut } from './data/auth'
import { createAvatarSignedUrl, saveAccountAppearance } from './data/avatar-storage'
import { demoProfile, freshDemo, groupKey, me, personalKey, sampleDemo, studentById } from './data/demo'
import { getProfile, hasRequiredProfileFields, updateProfile } from './data/profiles'
import { readDemo, saveDemo } from './data/storage'
import AuthPage, { AuthLinkPage } from './pages/AuthPage'
import ChatPage, { ChatsPage } from './pages/ChatPage'
import DoorsPage from './pages/DoorsPage'
import GroupsPage, { GroupPage } from './pages/GroupsPage'
import HomePage from './pages/HomePage'
import ProfilePage, { OwnProfilePage } from './pages/ProfilePage'
import RulesPage, { FinishedPage } from './pages/RulesPage'
import type { CurrentUser, ProfilePatch } from './types/api'
import type { Group, StudentProfile } from './types/demo'
import type { Profile } from './types/profile'
import { useAccountSession } from './useAccountSession'

const readRoute = () => window.location.hash.slice(1)
const go = (route: string) => { window.location.hash = route }

const DevAuthShowcase = import.meta.env.DEV ? lazy(() => import('./pages/AuthUiShowcase')) : null

export default function App() {
  const path = window.location.pathname
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    if (!import.meta.env.DEV) return
    const sync = () => setRoute(readRoute())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  if (DevAuthShowcase && route.startsWith('dev-auth-preview')) {
    const subpath = route.slice('dev-auth-preview'.length).replace(/^\/+/, '')
    return (
      <Suspense fallback={<main className="screen auth-screen"><p role="status">Завантажуємо прев’ю…</p></main>}>
        <DevAuthShowcase subpath={subpath} />
      </Suspense>
    )
  }
  if (path === '/auth/callback' || path === '/auth/callback/') return <div className="app"><AuthLinkPage recovery={false} /></div>
  if (path === '/reset-password' || path === '/reset-password/') return <div className="app"><AuthLinkPage recovery /></div>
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
    return (
      <div className="app">
        <AuthShell
        title="Твій профіль"
        subtitle={loadError ? 'Виникла проблема під час завантаження даних акаунта.' : 'Перевіряємо збережену анкету та налаштування.'}
      >
        <AuthStatusCard
          tone={loadError ? 'error' : 'loading'}
          icon={loadError ? 'alert' : 'refresh'}
          title={loadError ? 'Не вдалося завантажити профіль' : 'Завантажуємо профіль…'}
          statusText={loadError || 'Завантажуємо профіль…'}
          statusRole={loadError ? 'alert' : 'status'}
          description={loadError ? 'Перевір з’єднання з мережею та спробуй ще раз.' : 'Це займе лише мить.'}
        >
          {loadError && (
            <button
              type="button"
              className="button button--primary"
              onClick={() => {
                setLoadError('')
                setAttempt((current) => current + 1)
              }}
            >
              Спробувати ще раз
            </button>
          )}
          {signOutError && <p className="conflict" role="alert">{signOutError}</p>}
          <button type="button" className="button button--secondary" onClick={leaveAccount} disabled={signingOut}>
            Вийти з акаунта
          </button>
        </AuthStatusCard>
      </AuthShell>
      </div>
    )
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
  const [localState, setState] = useState(() => readDemo(account?.user.id))
  const [profileDraft, setProfileDraft] = useState<ProfilePatch>({})
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileNotice, setProfileNotice] = useState('')
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [colorPromptId, setColorPromptId] = useState<string>()
  const [page, id, section, parent] = route.split('/')
  const accountPhotoPath = account?.profile.avatar_photo_path ?? undefined
  const activePhotoUrl = accountPhotoPath ? photoUrls[accountPhotoPath] : undefined
  const state = account ? {
    ...localState,
    profile: accountStudentProfile(localState.profile, account.profile, profileDraft, activePhotoUrl),
    completed: account.profile.onboarding_completed,
  } : localState
  const { profile } = state
  const userId = account?.user.id
  const mounted = useRef(false)

  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    function navigate() {
      setRoute(readRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => { saveDemo(localState, userId) }, [localState, userId])

  useEffect(() => {
    const photoPath = account?.profile.avatar_photo_path
    if (!account || account.profile.avatar_mode !== 'photo' || !photoPath || photoUrls[photoPath]) return
    let active = true
    void createAvatarSignedUrl(photoPath).then((result) => {
      if (!active || !mounted.current) return
      if (result.ok) {
        setPhotoUrls((current) => ({ ...current, [photoPath]: result.data }))
      }
    })
    return () => { active = false }
  }, [account, photoUrls])

  async function saveAppearance(payload: AvatarSavePayload) {
    if (account) {
      const result = await saveAccountAppearance({
        user: account.user,
        previousProfile: account.profile,
        avatar: payload.avatar,
        mode: payload.mode,
        newPhoto: payload.newPhoto,
        removePhoto: payload.removePhoto,
      })
      if (!result.ok) {
        throw new Error(result.error.message)
      }
      if (!mounted.current) return
      account.onSaved(result.data.profile)
      setState((current) => ({
        ...current,
        profile: { ...current.profile, avatar: payload.avatar },
      }))
      const savedPath = result.data.profile.avatar_photo_path
      const localUrl = result.data.localPhotoUrl
      const removedOld = result.data.removedOldPhotoPath
      if ((savedPath && localUrl) || removedOld) {
        setPhotoUrls((current) => {
          const next = { ...current }
          if (removedOld) delete next[removedOld]
          if (savedPath && localUrl) next[savedPath] = localUrl
          return next
        })
      }
      return
    }

    setState((current) => ({
      ...current,
      profile: {
        ...current.profile,
        avatar: payload.avatar,
        avatarMode: payload.mode,
        avatarPhotoUrl: payload.newPhoto
          ? payload.newPhoto.dataUrl
          : payload.removePhoto
            ? undefined
            : current.profile.avatarPhotoUrl,
      },
    }))
  }

  function changeProfile(patch: Partial<StudentProfile>) {
    if (account) {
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

  function finishProfile() {
    if (account) {
      void saveAccountProfile(true)
      return
    }
    setState((current) => ({ ...current, step: 0, completed: true, profile: { ...current.profile, name: current.profile.name.trim() } }))
    go(id === 'edit' ? 'me' : 'ready')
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
      if (readRoute() === route) go(id === 'edit' ? 'me' : 'ready')
    } else {
      setProfileNotice('Зміни збережено.')
    }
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

  if (page === 'auth' && onSignedIn) {
    const mode = id === 'sign-up' || id === 'recover' ? id : 'sign-in'
    content = <AuthPage key={mode} mode={mode} onSignedIn={onSignedIn} />
  } else if (page === 'rules' || (!state.completed && page && page !== 'home' && page !== 'me' && page !== 'auth')) {
    const editing = id === 'edit' && state.completed
    content = <RulesPage profile={profile} step={state.step} editing={editing} onChange={changeProfile}
      onStep={(step) => setState((current) => ({ ...current, step }))}
      onFinish={finishProfile}
      isAccount={Boolean(account)}
      onSaveAppearance={saveAppearance}
      account={account ? {
        busy: profileBusy, error: profileError, notice: profileNotice, onSave: () => { void saveAccountProfile(false) },
      } : undefined} />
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
        active = section === 'group' ? 'groups' : section === 'chat' ? 'chat' : 'doors'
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
        content = <OwnProfilePage state={state} onChange={changeProfile} onSaveAppearance={saveAppearance} onVerify={() => changeProfile({ verified: true })}
          account={account ? { ...account, profile: account.profile } : undefined}
          onUnblock={(studentId) => setState((current) => ({ ...current, blocked: current.blocked.filter((item) => item !== studentId) }))}
          onReset={() => { setState(freshDemo()); setProfileDraft({}); setPhotoUrls({}); setColorPromptId(undefined); go('home') }} />
        break
      default:
        content = <HomePage hasProfile={state.completed} hasDraft={Boolean(profile.name || profile.age || state.step)}
          step={state.step} serverProfile={account?.profile}
          onDemo={account ? undefined : openDemo} account={Boolean(account)} checking={checking} sessionError={sessionError} />
    }
  }

  const hasAppearance = Boolean(profile.avatar || (profile.avatarMode === 'photo' && profile.avatarPhotoUrl))
  return <div className="app">{content}{active && <BottomNav active={active} avatarReminder={!hasAppearance} />}</div>
}
