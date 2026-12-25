import { useEffect, useState, useSyncExternalStore } from 'react'
import { messageOf } from '../lib/errors.ts'
import { GymStore, type GymSnapshot } from '../sync/gym-store.ts'

/** Opens the saved training log and syncs when the app returns to view or goes back online. */
export function useGymStore(userId: string) {
  const [store, setStore] = useState<GymStore | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isCurrent = true
    let opened: GymStore | null = null

    const sync = () => {
      if (document.visibilityState === 'visible') void opened?.sync()
    }

    GymStore.open(userId).then(
      (next) => {
        if (!isCurrent) return next.close()
        opened = next
        setStore(next)
        sync()
      },
      (failure: unknown) => isCurrent && setError(messageOf(failure)),
    )
    void navigator.storage?.persist?.()

    document.addEventListener('visibilitychange', sync)
    window.addEventListener('online', sync)
    return () => {
      isCurrent = false
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('online', sync)
      opened?.close()
    }
  }, [userId])

  return { store, error }
}

export function useSnapshot(store: GymStore): GymSnapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
