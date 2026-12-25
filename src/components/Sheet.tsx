import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react'

type Props = { title: string; closeLabel?: string; onClose: () => void; children: ReactNode }

/** A panel that slides over the current screen. */
export function Sheet({ title, closeLabel = 'Close', onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [])

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    const element = dialog.current
    if (!element || event.target !== element) return
    const rect = element.getBoundingClientRect()
    const clickedOutside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    if (clickedOutside) onClose()
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={handleBackdropClick}
      aria-labelledby={titleId}
      className="mx-auto mt-auto mb-0 h-[90dvh] max-h-none w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border-2 border-b-0 border-edge bg-page p-0 text-ink backdrop:bg-black/55"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b-2 border-edge bg-page/95 px-4 py-2.5 backdrop-blur-md">
        <h2 id={titleId} className="min-w-0 truncate text-lg font-extrabold tracking-tight">
          {title}
        </h2>
        <button type="button" className="min-h-10 shrink-0 px-2 link" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
      <div className="px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  )
}
