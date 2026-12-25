import { expect, test } from 'bun:test'
import { formatClock, formatDuration, formatSet, readClock, readNumber } from './format.ts'

test('times are typed without a colon and read back with one', () => {
  expect(['130', '45', '5', '1:30', '10000', ''].map(readClock)).toEqual([90, 45, 5, 90, 6000, null])
  expect([90, 5, 3725, -3].map(formatClock)).toEqual(['1:30', '0:05', '1:02:05', '0:00'])
})

test('weights accept a comma or a dot', () => {
  expect(['62,5', '62.5', '62,', '', 'x'].map(readNumber)).toEqual([62.5, 62.5, 62, null, null])
})

test('sets read naturally for every kind of exercise', () => {
  const set = { id: '', isWarmup: false, weight: 62.5, reps: 8, seconds: 90 }
  expect(formatSet('weight-reps', set)).toBe('62,5 kg × 8')
  expect(formatSet('weight-time', set)).toBe('62,5 kg × 1:30')
  expect(formatSet('reps', set)).toBe('8 reps')
  expect(formatSet('time', set)).toBe('1:30')
})

test('durations', () => {
  expect(formatDuration('2026-12-01T10:00:00Z', '2026-12-01T11:05:00Z')).toBe('1 h 5 min')
  expect(formatDuration('2026-12-01T10:00:00Z', '2026-12-01T10:00:10Z')).toBe('1 min')
})
