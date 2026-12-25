import { Library, type Sex } from '../../vendor/exercise-player/asset.ts'
import { EXERCISE_FILES } from './catalog.ts'

/** The service worker keeps every exercise file that passes through it in this cache. */
const CACHE_NAME = 'exercises'

/** Loads the files of these exercises once, so their 3D demos work in a gym without signal. */
export async function saveForOffline(ids: string[], body: Sex, signal: AbortSignal): Promise<void> {
  const cache = await caches.open(CACHE_NAME)
  const library = new Library(EXERCISE_FILES)
  for (const id of ids) {
    if (signal.aborted) return
    // Written last, so a download that was cut off starts again.
    const marker = `${EXERCISE_FILES}/saved/${id}-${body}`
    if (await cache.match(marker)) continue
    await loadFiles(library, id, body, signal)
    await cache.put(marker, new Response())
  }
}

async function loadFiles(library: Library, id: string, body: Sex, signal: AbortSignal) {
  const { header } = await library.clip(id, body, signal)
  const { rig, prop, stationary, pieces = [], rigid = [] } = header
  const equipment = [prop, stationary, ...pieces.map(([name]) => name), ...rigid]
  await Promise.all([
    library.rig(rig),
    fetch(library.skin(body), { signal }).then((response) => response.arrayBuffer()),
    ...equipment.filter((name) => name !== undefined).map((name) => library.equipment(name)),
  ])
}
