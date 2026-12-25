import type { Measure, WorkoutSet } from './types.ts'

const twoDecimals = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const oneDecimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })

export function formatWeight(kilograms: number): string {
  return `${twoDecimals.format(kilograms)} kg`
}

export function formatNumber(value: number): string {
  return oneDecimal.format(value)
}

/** "1:30" for 90 seconds, "1:02:05" above an hour. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  const [hours, minutes] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60]
  const rest = String(seconds % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

export function formatDuration(from: string, to: string): string {
  const minutes = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60_000))
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

/** Reads "62,5" and "62.5" alike. */
export function readNumber(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'))
  return text.trim() === '' || !Number.isFinite(value) ? null : value
}

/** A number keypad has no colon, so "130" reads as 1:30. */
export function readClock(text: string): number | null {
  const digits = text.replace(/\D/g, '')
  if (digits === '') return null
  return Number(digits.slice(0, -2)) * 60 + Number(digits.slice(-2))
}

export function formatSet(measure: Measure, { weight, reps, seconds }: WorkoutSet): string {
  const load = weight === null ? '–' : formatWeight(weight)
  switch (measure) {
    case 'weight-reps':
      return `${load} × ${reps ?? '–'}`
    case 'weight-time':
      return `${load} × ${formatClock(seconds ?? 0)}`
    case 'reps':
      return `${reps ?? '–'} reps`
    case 'time':
      return formatClock(seconds ?? 0)
  }
}

export function formatScore(measure: Measure, score: number): string {
  switch (measure) {
    case 'weight-reps':
    case 'weight-time':
      return `${formatNumber(score)} kg`
    case 'reps':
      return `${score} reps`
    case 'time':
      return formatClock(score)
  }
}
