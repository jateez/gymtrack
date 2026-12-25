import { useEffect, useId, useRef, type ReactNode } from 'react'

type Props = { title: string; closeLabel?: string; onClose: () => void; children: ReactNode }

/** A panel that slides over the current screen. */
export function Sheet({ title, closeLabel = 'Close', onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => dialog.current?.showModal(), [])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby={titleId}
      className="mx-auto mt-auto mb-0 h-[92dvh] max-h-none w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-xl border-2 border-b-0 border-edge bg-page text-ink backdrop:bg-black/50"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b-2 border-edge bg-page px-4 py-2">
        <h2 id={titleId} className="min-w-0 text-xl font-extrabold">
          {title}
        </h2>
        <button type="button" className="min-h-11 shrink-0 px-2 link" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
      <div className="px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  )
}
