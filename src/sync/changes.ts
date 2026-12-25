import type { Routine, Workout } from '../lib/types.ts'

export type Tables = { workouts: Workout; routines: Routine }
export type TableName = keyof Tables

/** Something the person did that the server still has to hear about. */
export type Change = {
  [T in TableName]:
    | { type: 'save'; table: T; record: Tables[T] }
    | { type: 'delete'; table: T; id: string; deletedAt: string }
}[TableName]

/** Workouts are newest first, routines by name. */
export type GymData = { [T in TableName]: Tables[T][] }

export type ServerRecord<T> = T & { updated_at: string; deleted_at: string | null }

/** Position of the last change received from a table. */
export type Cursor = { updatedAt: string; id: string }
export type Cursors = Partial<Record<TableName, Cursor>>

export type PulledTable<T> = {
  records: ServerRecord<T>[]
  cursor: Cursor | undefined
  /** True when `records` is the complete list instead of recent changes. */
  isComplete: boolean
}
export type Pulled = { [T in TableName]: PulledTable<Tables[T]> }

export const EMPTY_DATA: GymData = { workouts: [], routines: [] }

export function applyChange(data: GymData, change: Change): GymData {
  const id = change.type === 'save' ? change.record.id : change.id
  const current: { id: string }[] = data[change.table]
  const others = current.filter((record) => record.id !== id)
  const records = change.type === 'save' ? [...others, change.record] : others
  return inOrder({ ...data, [change.table]: records })
}

/** Server data wins, except for changes the server has not received yet. */
export function mergePulled(data: GymData, pulled: Pulled, waiting: Change[]): GymData {
  const merged = inOrder({
    workouts: mergeTable(data.workouts, pulled.workouts),
    routines: mergeTable(data.routines, pulled.routines),
  })
  return waiting.reduce(applyChange, merged)
}

function mergeTable<T extends { id: string }>(current: T[], pulled: PulledTable<T>): T[] {
  const records = new Map(pulled.isComplete ? [] : current.map((record) => [record.id, record]))
  for (const { updated_at: _, deleted_at, ...record } of pulled.records) {
    if (deleted_at) records.delete(record.id)
    else records.set(record.id, record as unknown as T)
  }
  return [...records.values()]
}

/** Records are read from the device in key order, so they are sorted there too. */
export function inOrder({ workouts, routines }: GymData): GymData {
  return {
    workouts: workouts.toSorted((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at)),
    routines: routines.toSorted((a, b) => a.name.localeCompare(b.name)),
  }
}
