/**
 * Downloads the 3D exercises into `public/exercises` and writes the list the app uses.
 * They take about 290 MB, so they are not kept in git.
 */
import { $ } from 'bun'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { Exercise, ExerciseCatalog } from '../src/lib/types.ts'
import { readClip } from '../vendor/exercise-player/asset.ts'
import { equipmentOf, measureOf, type Source } from './classify.ts'

const REPOSITORY = 'https://github.com/cihataykas/talktofit-3d-exercises'
// Git checks the files against this id, so a changed download is refused.
const COMMIT = 'f28f0b3bc43bdb826dd366a48aceba1b00261d20'
const VERSION = COMMIT.slice(0, 7)

const root = join(import.meta.dir, '..')
const folder = join(root, 'public/exercises')
const target = join(folder, VERSION)

type SourceExercise = Pick<Exercise, 'id' | 'name' | 'muscles' | 'mistakes'> & { set: string }

if (existsSync(target)) {
  console.log(`Exercises ${VERSION} are already here.`)
} else {
  await download()
}

async function download(): Promise<void> {
  await mkdir(join(root, 'node_modules/.tmp'), { recursive: true })
  const work = await mkdtemp(join(root, 'node_modules/.tmp/exercises-'))
  try {
    console.log('Downloading the exercises, about 150 MB...')
    await $`git init -q && git fetch -q --depth 1 ${REPOSITORY} ${COMMIT} && git checkout -q FETCH_HEAD -- data LICENSE`.cwd(work)

    const data = join(work, 'data')
    await writeCatalog(data)
    await rename(join(work, 'LICENSE'), join(data, 'LICENSE.txt'))
    await rm(join(data, 'catalog.json'))
    await rm(folder, { recursive: true, force: true })
    await mkdir(folder, { recursive: true })
    await rename(data, target)
    console.log(`Exercises ${VERSION} are ready.`)
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

async function writeCatalog(data: string): Promise<void> {
  const sources = (await Bun.file(join(data, 'catalog.json')).json()) as SourceExercise[]
  const exercises = await Promise.all(sources.map((source) => describe(data, source)))
  const catalog: ExerciseCatalog = {
    version: VERSION,
    exercises: exercises.toSorted((a, b) => a.name.localeCompare(b.name, 'en')),
  }
  const lines = catalog.exercises.map((exercise) => `    ${JSON.stringify(exercise)}`).join(',\n')
  await Bun.write(
    join(root, 'src/exercises/catalog.json'),
    `{\n  "version": "${VERSION}",\n  "exercises": [\n${lines}\n  ]\n}\n`,
  )
}

async function describe(data: string, exercise: SourceExercise): Promise<Exercise> {
  const { id, name, set, muscles, mistakes } = exercise
  const bytes = await Bun.file(join(data, `clips/${id}-male.bin`)).arrayBuffer()
  const { prop, pieces = [] } = readClip(bytes).header
  const source: Source = { name, set, prop, machines: pieces.map(([piece]) => piece) }
  return { id, name, equipment: equipmentOf(source), measure: measureOf(source), muscles, mistakes }
}
