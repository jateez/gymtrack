import { inOrder, type Change, type Cursors, type GymData, type TableName } from './changes.ts'

export type QueuedChange = { sequence: number; change: Change }

type Details = { cursors: Cursors; lastSyncedAt: string | null }

export type SavedGym = Details & { data: GymData; queue: QueuedChange[] }

const TABLE_NAMES: TableName[] = ['workouts', 'routines']
const STORE_NAMES = [...TABLE_NAMES, 'queue', 'details'] as const
const DETAILS_KEY = 'details'

type Stores = Record<(typeof STORE_NAMES)[number], IDBObjectStore>

const databaseName = (userId: string) => `gymtrack-${userId}`

/** Everything the app needs to run without a connection, kept in this browser. */
export class LocalDatabase {
  readonly #connection: IDBDatabase

  private constructor(connection: IDBDatabase) {
    this.#connection = connection
  }

  static async open(userId: string): Promise<LocalDatabase> {
    const request = indexedDB.open(databaseName(userId), 1)
    request.onupgradeneeded = () => {
      for (const name of TABLE_NAMES) request.result.createObjectStore(name, { keyPath: 'id' })
      request.result.createObjectStore('queue', { keyPath: 'sequence' })
      request.result.createObjectStore('details')
    }
    const connection = await settled(request)
    connection.onversionchange = () => connection.close()
    return new LocalDatabase(connection)
  }

  static delete(userId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(databaseName(userId))
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
      request.onblocked = () =>
        reject(new Error('Close other Gymtrack tabs first so local data can be removed.'))
    })
  }

  async read(): Promise<SavedGym> {
    const stores = this.#stores('readonly')
    const [workouts, routines, queue, details] = await Promise.all([
      settled(stores.workouts.getAll()),
      settled(stores.routines.getAll()),
      settled<QueuedChange[]>(stores.queue.getAll()),
      settled<Details | undefined>(stores.details.get(DETAILS_KEY)),
    ])
    return {
      data: inOrder({ workouts, routines }),
      queue,
      cursors: details?.cursors ?? {},
      lastSyncedAt: details?.lastSyncedAt ?? null,
    }
  }

  async saveChanges(items: QueuedChange[]): Promise<void> {
    await this.#write((stores) => {
      for (const queued of items) {
        stores.queue.put(queued)
        const { change } = queued
        if (change.type === 'save') stores[change.table].put(change.record)
        else stores[change.table].delete(change.id)
      }
    })
  }

  async removeFromQueue(sequence: number): Promise<void> {
    await this.#write((stores) => stores.queue.delete(sequence))
  }

  /** Writes only the records that differ, so a routine sync stays cheap. */
  async saveSynced(previous: GymData, { data, cursors, lastSyncedAt }: SavedGym): Promise<void> {
    await this.#write((stores) => {
      for (const table of TABLE_NAMES) writeDifference(stores[table], previous[table], data[table])
      stores.details.put({ cursors, lastSyncedAt } satisfies Details, DETAILS_KEY)
    })
  }

  close(): void {
    this.#connection.close()
  }

  #stores(mode: IDBTransactionMode): Stores {
    const transaction = this.#connection.transaction(STORE_NAMES, mode)
    return {
      workouts: transaction.objectStore('workouts'),
      routines: transaction.objectStore('routines'),
      queue: transaction.objectStore('queue'),
      details: transaction.objectStore('details'),
    }
  }

  #write(action: (stores: Stores) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const stores = this.#stores('readwrite')
      const { transaction } = stores.details
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
      action(stores)
    })
  }
}

function writeDifference(
  store: IDBObjectStore,
  previous: { id: string }[],
  current: { id: string }[],
): void {
  const known = new Map(previous.map((record) => [record.id, record]))
  for (const record of current) {
    if (known.get(record.id) !== record) store.put(record)
    known.delete(record.id)
  }
  for (const id of known.keys()) store.delete(id)
}

function settled<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
