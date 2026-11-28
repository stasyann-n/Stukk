import { useEffect, useState } from 'react'
import { getCompatibility } from './data/compatibility'
import { candidates, findCandidate } from './data/demo'
import { readDemo, saveDemo } from './data/storage'
import ApartmentsPage from './pages/ApartmentsPage'
import ChatPage, { EmptyChatsPage } from './pages/ChatPage'
import DoorsPage from './pages/DoorsPage'
import HomePage from './pages/HomePage'
import ProfilePage from './pages/ProfilePage'
import RulesPage from './pages/RulesPage'
import type { Candidate, Filter } from './types/demo'

function readRoute() {
  const [page, id, source] = window.location.hash.slice(1).split('/')
  return { page, id, source }
}

function go(hash: string) {
  window.location.hash = hash
}

export default function App() {
  const [route, setRoute] = useState(readRoute)
  const [demo, setDemo] = useState(readDemo)

  useEffect(() => {
    function onNavigate() {
      setRoute(readRoute())
      window.scrollTo(0, 0)
    }

    window.addEventListener('hashchange', onNavigate)
    return () => window.removeEventListener('hashchange', onNavigate)
  }, [])

  useEffect(() => {
    saveDemo(demo)
  }, [demo])

  const candidate = candidates[demo.candidateIndex] ?? candidates[0]
  const profile = findCandidate(route.id)
  const match = findCandidate(demo.matches.at(-1))
  const chat = route.id && demo.matches.includes(route.id) ? findCandidate(route.id) : match

  function nextCandidate(from: Candidate) {
    setDemo((state) => ({
      ...state,
      candidateIndex: (candidates.indexOf(from) + 1) % candidates.length,
    }))
    go('doors')
  }

  function toggleSaved(id: string) {
    setDemo((state) => ({
      ...state,
      savedIds: state.savedIds.includes(id) ? state.savedIds.filter((savedId) => savedId !== id) : [...state.savedIds, id],
    }))
  }

  function knock(person: Candidate) {
    setDemo((state) => ({
      ...state,
      knockedIds: state.knockedIds.includes(person.id) ? state.knockedIds : [...state.knockedIds, person.id],
      matches: person.reciprocates && !state.matches.includes(person.id) ? [...state.matches, person.id] : state.matches,
    }))
    if (person.reciprocates) go(`chat/${person.id}`)
  }

  function isPending(person: Candidate) {
    return demo.knockedIds.includes(person.id) && !demo.matches.includes(person.id)
  }

  function applyFilter(apartmentFilter: Filter) {
    setDemo((state) => ({ ...state, apartmentFilter }))
  }

  function sendMessage(id: string, message: string) {
    setDemo((state) => ({
      ...state,
      messages: { ...state.messages, [id]: [...(state.messages[id] ?? []), message] },
    }))
  }

  let content
  switch (route.page) {
    case 'rules':
      content = <RulesPage
        preferences={demo.preferences}
        fromApp={route.id === 'edit'}
        onChange={(preferences) => setDemo((state) => ({ ...state, preferences }))}
      />
      break
    case 'profile':
      if (profile) {
        content = <ProfilePage
          candidate={profile}
          preferences={demo.preferences}
          pending={isPending(profile)}
          fromChat={route.source === 'chat' && demo.matches.includes(profile.id)}
          onNext={() => nextCandidate(profile)}
          onKnock={() => knock(profile)}
        />
        break
      }
      // An unknown candidate link still opens the browsing screen.
    case 'doors':
      content = <DoorsPage
        candidate={candidate}
        preferences={demo.preferences}
        score={getCompatibility(demo.preferences, candidate).total}
        saved={demo.savedIds.includes(candidate.id)}
        pending={isPending(candidate)}
        onNext={() => nextCandidate(candidate)}
        onKnock={() => knock(candidate)}
        onSave={() => toggleSaved(candidate.id)}
      />
      break
    case 'chat':
      content = chat ? <ChatPage
        key={chat.id}
        candidate={chat}
        score={getCompatibility(demo.preferences, chat).total}
        messages={demo.messages[chat.id] ?? []}
        onSend={(message) => sendMessage(chat.id, message)}
        onOpenListing={() => applyFilter('all')}
      /> : <EmptyChatsPage />
      break
    case 'apartments':
      content = <ApartmentsPage budget={demo.preferences.budget} filter={demo.apartmentFilter} match={match} onFilter={applyFilter} />
      break
    default:
      content = <HomePage />
  }

  return <div className="app">{content}</div>
}
