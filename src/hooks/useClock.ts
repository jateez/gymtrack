import { useEffect, useState } from 'react'

/** The time in milliseconds, updated every second and immediately when returning to the app. */
export function useClock(): number {
  const [time, setTime] = useState(Date.now)

  useEffect(() => {
    const tick = () => setTime(Date.now())
    const timer = setInterval(tick, 1000)
    const onVisible = () => {
      if (!document.hidden) tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return time
}
