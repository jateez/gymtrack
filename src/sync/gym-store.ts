import { messageOf } from '../lib/errors.ts'
import { applyChange, mergePulled, type Change, type GymData } from './changes.ts'
import { LocalDatabase, type QueuedChange, type SavedGym } from './local-database.ts'
import { isRefusal, pull, push, requireSession } from './server.ts'

export type GymSnapshot = GymData & {
  waitingCount: number
  lastSyncedAt: string | null
  syncError: string | null
}

/**
 * Holds the training log in memory, saves it on the device, and syncs it when there is a
 * connection. Screens only ever read from here, so they work the same offline.
 */
export class GymStore {
  readonly #database: LocalDatabase
  readonly #listeners = new Set<() => void>()
  #gym: SavedGym
  #nextSequence: number
  #syncError: string | null = null
  #snapshot: GymSnapshot
  #activeSync: Promise<void> | null = null
  #isClosed = false

  private constructor(database: LocalDatabase, gym: SavedGym) {
    this.#database = database
    this.#gym = gym
    this.#nextSequence = gym.queue.reduce((max, item) => Math.max(max, item.sequence), 0)
    this.#snapshot = this.#takeSnapshot()
  }

  static async open(userId: string): Promise<GymStore> {
    const database = await LocalDatabase.open(userId)
    return new GymStore(database, await database.read())
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  readonly getSnapshot = (): GymSnapshot => this.#snapshot

  /** Resolves once the changes are safe on this device; uploading happens afterwards. */
  readonly change = async (...changes: Change[]): Promise<void> => {
    if (changes.length === 0) return
    const queuedItems: QueuedChange[] = []
    let nextData = this.#gym.data
    for (const change of changes) {
      this.#nextSequence += 1
      queuedItems.push({ sequence: this.#nextSequence, change })
      nextData = applyChange(nextData, change)
    }
    this.#gym = {
      ...this.#gym,
      data: nextData,
      queue: [...this.#gym.queue, ...queuedItems],
    }
    await this.#database.saveChanges(queuedItems)
    this.#publish()
    void this.sync()
  }

  sync(): Promise<void> {
    this.#activeSync ??= this.#syncUntilSettled().finally(() => {
      this.#activeSync = null
      // A change made in the last moments of a sync still has to go out.
      if (this.#gym.queue.length > 0 && this.#canSync() && !this.#syncError) void this.sync()
    })
    return this.#activeSync
  }

  close(): void {
    this.#isClosed = true
    this.#listeners.clear()
    this.#database.close()
  }

  async #syncUntilSettled(): Promise<void> {
    if (!this.#canSync()) return
    try {
      await requireSession()
      let refusal: string | null = null
      do {
        const uploadError = await this.#upload()
        if (uploadError) refusal = uploadError
        await this.#download()
      } while (this.#gym.queue.length > 0 && !this.#isClosed)
      this.#syncError = refusal
    } catch (error) {
      this.#syncError = navigator.onLine ? messageOf(error) : null
    }
    this.#publish()
  }

  #canSync(): boolean {
    return navigator.onLine && !this.#isClosed
  }

  async #upload(): Promise<string | null> {
    let refusal: string | null = null
    let next: QueuedChange | undefined
    while ((next = this.#gym.queue[0]) && !this.#isClosed) {
      try {
        await push(next.change)
      } catch (error) {
        if (!isRefusal(error)) throw error
        refusal = `A change could not be saved: ${messageOf(error)}`
        // Start over from the server's version to undo the refused change here.
        this.#gym = { ...this.#gym, cursors: {} }
      }
      this.#gym = { ...this.#gym, queue: this.#gym.queue.slice(1) }
      if (!this.#isClosed) await this.#database.removeFromQueue(next.sequence)
    }
    return refusal
  }

  async #download(): Promise<void> {
    const pulled = await pull(this.#gym.cursors)
    if (this.#isClosed) return

    const previous = this.#gym.data
    const waiting = this.#gym.queue.map(({ change }) => change)
    this.#gym = {
      ...this.#gym,
      data: mergePulled(previous, pulled, waiting),
      cursors: { workouts: pulled.workouts.cursor, routines: pulled.routines.cursor },
      lastSyncedAt: new Date().toISOString(),
    }
    await this.#database.saveSynced(previous, this.#gym)
  }

  #publish(): void {
    if (this.#isClosed) return
    this.#snapshot = this.#takeSnapshot()
    for (const listener of this.#listeners) listener()
  }

  #takeSnapshot(): GymSnapshot {
    return {
      ...this.#gym.data,
      waitingCount: this.#gym.queue.length,
      lastSyncedAt: this.#gym.lastSyncedAt,
      syncError: this.#syncError,
    }
  }
}
