import { createContext, useContext, useEffect, useState } from 'react'
import { migrateAvatar } from './data/avatar'
import { getDiscovery, updateDiscovery, type DiscoveryPatch } from './data/knocks'
import type { Discovery } from './types/knocks'
import type { StudentProfile } from './types/demo'

export function useDiscovery(userId: string | undefined, local: StudentProfile) {
  const [settings, setSettings] = useState<Discovery | null>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!userId) return
    let active = true
    async function load(id: string) {
      const result = await getDiscovery(id)
      if (!active) return
      if (result.ok) setSettings(result.data)
      setError(result.ok ? '' : result.error.message)
    }
    void load(userId)
    return () => { active = false }
  }, [userId, attempt])

  const avatar = migrateAvatar(settings?.avatar) ?? local.avatar
  const profile = userId ? { ...local, hidden: settings?.hidden ?? true, status: settings?.status ?? local.status, avatar } : local

  async function save(patch: DiscoveryPatch) {
    if (!userId || saving || settings === undefined) return
    setSaving(true)
    setError('')
    const result = await updateDiscovery(userId, {
      ...patch,
      status: settings ? patch.status : patch.status ?? local.status,
      avatar: patch.avatar ?? (settings?.avatar ? undefined : avatar),
    })
    if (result.ok) setSettings(result.data)
    else setError(result.error.message)
    setSaving(false)
  }

  return {
    profile, save, saving, error, ready: settings !== undefined,
    retry: () => { setError(''); setAttempt((n) => n + 1) },
  }
}

export type DiscoveryControls = ReturnType<typeof useDiscovery>
export const DiscoveryContext = createContext<DiscoveryControls | undefined>(undefined)
export const useDiscoveryControls = () => useContext(DiscoveryContext)
