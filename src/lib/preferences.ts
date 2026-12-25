import type { Sex } from '../../vendor/exercise-player/asset.ts'

export type Preferences = { body: Sex; restSeconds: number }

export const DEFAULT_PREFERENCES: Preferences = { body: 'male', restSeconds: 90 }
export const REST_CHOICES = [30, 60, 90, 120, 180, 240]
