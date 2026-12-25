import type { Equipment, Measure } from '../src/lib/types.ts'

/** What the source files say about an exercise. */
export type Source = { name: string; set: string; prop?: string; machines: string[] }

// The first match wins, so the more specific words come first.
const NAMED_EQUIPMENT: [RegExp, Equipment][] = [
  [/^bodyweight/i, 'Bodyweight'],
  [/^barbell/i, 'Barbell'],
  [/^cable/i, 'Cable'],
  [/suspension/i, 'Suspension'],
  [/\bband(ed|s)?\b|pallof press$/i, 'Band'],
  [/smith|machine|lever|hammer strength|belt squat|hack squat|leg press|calf press/i, 'Machine'],
  [/cable|pulldown|pushdown/i, 'Cable'],
  [/kettlebell/i, 'Kettlebell'],
  [/dumbbell/i, 'Dumbbell'],
  [/barbell|trap bar|ez bar|landmine|meadows|t-bar|t bar/i, 'Barbell'],
  [/plate|backpack|wall ball|medicine ball|wrist roller|^weighted/i, 'Other'],
]

const PROP_EQUIPMENT: [RegExp, Equipment][] = [
  [/^bar|^ez|trapbar|cambered/, 'Barbell'],
  [/dumbbell/, 'Dumbbell'],
  [/kettlebell|swing-bell/, 'Kettlebell'],
  [/./, 'Other'],
]

const HELD_STILL =
  /plank(?! lateral)|\bhold\b|\bhang$|wall sit|stretch$|single leg balance|isometric|bear crawl|mountain climber|jump rope|plate pinch/i
const CARRIED = /\bcarry\b/i
const NEVER_LOADED = /push-?\s?ups?\b|assisted.*pull|assisted pistol/i

export function equipmentOf({ name, set, prop, machines }: Source): Equipment {
  if (set === 'r_cardio') return 'Cardio'
  const named = NAMED_EQUIPMENT.find(([pattern]) => pattern.test(name))
  if (named) return named[1]
  if (prop) return PROP_EQUIPMENT.find(([pattern]) => pattern.test(prop))![1]
  if (machines.some((machine) => machine.includes('cable'))) return 'Cable'
  if (machines.some((machine) => !/bench/.test(machine))) return 'Machine'
  return 'Bodyweight'
}

export function measureOf(source: Source): Measure {
  const { name, set } = source
  const equipment = equipmentOf(source)
  const isLoaded = !['Bodyweight', 'Band', 'Suspension', 'Cardio'].includes(equipment)

  if (set === 'r_cardio') return 'time'
  if (CARRIED.test(name)) return 'weight-time'
  if (HELD_STILL.test(name)) return isLoaded ? 'weight-time' : 'time'
  if (set === 'q_mobility') return /^neck/i.test(name) ? 'reps' : 'time'
  return isLoaded && !NEVER_LOADED.test(name) ? 'weight-reps' : 'reps'
}
