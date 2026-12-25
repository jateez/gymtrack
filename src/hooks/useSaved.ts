import { useState } from 'react'

/** State that survives closing the app. */
export function useSaved<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => read(key) ?? initial)

  function save(next: T) {
    setValue(next)
    if (next === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(next))
  }

  return [value, save] as const
}

function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}
