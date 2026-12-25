import { useState } from 'react'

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
