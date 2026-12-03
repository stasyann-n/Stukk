import { useCallback, useEffect, useRef, useState } from 'react'
import { getCurrentUser, subscribeToAuthChanges } from './data/auth'
import type { CurrentUser } from './types/api'

export function useAccountSession() {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [checking, setChecking] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const version = useRef(0)

  const acceptUser = useCallback((next: CurrentUser | null) => {
    version.current += 1
    setUser(next)
    setChecking(false)
    setSessionError('')
  }, [])

  useEffect(() => {
    let active = true
    const startingVersion = version.current
    const subscription = subscribeToAuthChanges(({ event, user }) => {
      if (event !== 'INITIAL_SESSION') acceptUser(user)
    })
    void getCurrentUser().then((result) => {
      if (!active || version.current !== startingVersion) return
      if (result.ok) acceptUser(result.data)
      else {
        setChecking(false)
        if (result.error.code !== 'configuration') setSessionError(result.error.message)
      }
    })
    return () => {
      active = false
      if (subscription.ok) subscription.data()
    }
  }, [acceptUser])

  return { user, checking, sessionError, acceptUser }
}
