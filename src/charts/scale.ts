const STEPS = [1, 2, 2.5, 5, 10]

/** Round axis ticks that enclose the values. It need not start at zero: only lines use it. */
export function ticksAround(min: number, max: number, count = 3): number[] {
  const rough = Math.max(max - min, max * 0.1, 1) / count
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = magnitude * STEPS.find((candidate) => candidate * magnitude >= rough)!
  const first = Math.floor(min / step)
  const last = Math.max(first + 1, Math.ceil(max / step))
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step)
}
