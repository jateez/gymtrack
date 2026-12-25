import { auth, database } from '../lib/supabase.ts'
import type {
  Change,
  Cursor,
  Cursors,
  Pulled,
  PulledTable,
  ServerRecord,
  TableName,
  Tables,
} from './changes.ts'

const PAGE_SIZE = 500
// A slow write can commit just after a newer one was read, so look back a little.
const OVERLAP_MS = 60_000
const COLUMNS: Record<TableName, string> = {
  workouts: 'id, name, started_at, finished_at, note, exercises, updated_at, deleted_at',
  routines: 'id, name, exercises, updated_at, deleted_at',
}

export async function requireSession(): Promise<void> {
  const { data, error } = await auth.getSession()
  if (error) throw error
  if (!data.session) throw new Error('Sign in again to sync.')
}

export async function push(change: Change): Promise<void> {
  const table = database.from(change.table)
  if (change.type === 'save') await table.upsert<Tables[TableName]>(change.record).throwOnError()
  else await table.update({ deleted_at: change.deletedAt }).eq('id', change.id).throwOnError()
}

/** True when the server understood a change and refused it, so retrying cannot help. */
export function isRefusal(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) return false
  return /^2[23]/.test(String(error.code))
}

export async function pull(cursors: Cursors): Promise<Pulled> {
  const [workouts, routines] = await Promise.all([
    pullTable('workouts', cursors.workouts),
    pullTable('routines', cursors.routines),
  ])
  return { workouts, routines }
}

async function pullTable<T extends TableName>(
  table: T,
  cursor: Cursor | undefined,
): Promise<PulledTable<Tables[T]>> {
  const records: ServerRecord<Tables[T]>[] = []
  let position = cursor && {
    updatedAt: new Date(Date.parse(cursor.updatedAt) - OVERLAP_MS).toISOString(),
    id: '00000000-0000-0000-0000-000000000000',
  }

  for (;;) {
    let query = database.from(table).select(COLUMNS[table])
    if (position) {
      const { updatedAt, id } = position
      query = query.or(`updated_at.gt."${updatedAt}",and(updated_at.eq."${updatedAt}",id.gt.${id})`)
    }
    const { data } = await query.order('updated_at').order('id').limit(PAGE_SIZE).throwOnError()
    const page = data as unknown as ServerRecord<Tables[T]>[]
    records.push(...page)

    const last = page.at(-1)
    if (last) position = { updatedAt: last.updated_at, id: last.id }
    if (page.length < PAGE_SIZE) break
  }

  const newest = records.at(-1)
  return {
    records,
    cursor: newest ? { updatedAt: newest.updated_at, id: newest.id } : cursor,
    isComplete: cursor === undefined,
  }
}
