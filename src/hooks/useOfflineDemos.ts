import { useEffect } from 'react'
import type { Sex } from '../../vendor/exercise-player/asset.ts'
import { saveForOffline } from '../exercises/offline.ts'
import type { Routine } from '../lib/types.ts'
import { useOnline } from './useOnline.ts'

/** Keeps the 3D demos of your routines on the device. */
export function useOfflineDemos(routines: Routine[], body: Sex): void {
  const isOnline = useOnline()
  const ids = [
    ...new Set(routines.flatMap(({ exercises }) => exercises.map(({ exerciseId }) => exerciseId))),
  ].join(' ')

  useEffect(() => {
    if (!isOnline || !ids || !navigator.serviceWorker) return
    const request = new AbortController()
    navigator.serviceWorker.ready
      .then(() => saveForOffline(ids.split(' '), body, request.signal))
      // Missing demos are tried again next time; nothing else depends on them.
      .catch(() => {})
    return () => request.abort()
  }, [ids, body, isOnline])
}
