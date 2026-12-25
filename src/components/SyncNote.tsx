import { useOnline } from '../hooks/useOnline.ts'
import { dayLabel, timeLabel } from '../lib/days.ts'
import type { GymSnapshot } from '../sync/gym-store.ts'
import { ErrorNote } from './ErrorNote.tsx'

type Props = Pick<GymSnapshot, 'waitingCount' | 'lastSyncedAt' | 'syncError'>

export function SyncNote({ waitingCount, lastSyncedAt, syncError }: Props) {
  const isOnline = useOnline()
  if (isOnline) return syncError ? <ErrorNote message={syncError} /> : null

  return (
    <p role="status" className="mb-2 rounded-md border-2 border-edge px-3 py-2 text-sm">
      <strong>Offline.</strong>{' '}
      {waitingCount > 0
        ? `${waitingCount} ${waitingCount === 1 ? 'change' : 'changes'} will upload when you reconnect.`
        : lastSyncedAt && `Last updated ${dayLabel(lastSyncedAt)}, ${timeLabel(lastSyncedAt)}.`}
    </p>
  )
}
