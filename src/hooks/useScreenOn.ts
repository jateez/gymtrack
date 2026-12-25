import { useEffect } from 'react'

/** Keeps the screen from locking, so the rest timer stays visible and can make a sound. */
export function useScreenOn(isNeeded: boolean): void {
  useEffect(() => {
    if (!isNeeded || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let isCurrent = true

    // The browser drops the lock whenever the app goes to the background.
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      const next = await navigator.wakeLock.request('screen').catch(() => null)
      if (isCurrent) lock = next
      else void next?.release()
    }

    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      isCurrent = false
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [isNeeded])
}
