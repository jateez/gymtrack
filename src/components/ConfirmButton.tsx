import { useEffect, useState } from 'react'

const RESET_MS = 3_500

type Props = {
  label: string
  question: string
  className?: string
  disabled?: boolean
  onConfirm: () => void
}

/** Asks once more on the button itself before doing something that cannot be undone. */
export function ConfirmButton({ label, question, className, disabled, onConfirm }: Props) {
  const [isAsking, setIsAsking] = useState(false)

  // iOS Safari does not reliably fire blur on buttons when tapping away.
  useEffect(() => {
    if (!isAsking) return
    const timer = window.setTimeout(() => setIsAsking(false), RESET_MS)
    return () => window.clearTimeout(timer)
  }, [isAsking])

  return (
    <button
      type="button"
      className={className}
      disabled={disabled}
      onBlur={() => setIsAsking(false)}
      onClick={() => (isAsking ? onConfirm() : setIsAsking(true))}
    >
      {isAsking ? question : label}
    </button>
  )
}
