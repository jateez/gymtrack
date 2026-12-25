// Creating a formatter is slow, so lists share these.
const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const SHORT_DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

export function dayLabel(moment: string | Date): string {
  return DAY.format(new Date(moment))
}

export function shortDayLabel(moment: string | Date): string {
  return SHORT_DAY.format(new Date(moment))
}

export function timeLabel(moment: string | Date): string {
  return TIME.format(new Date(moment))
}

export function addDays(date: Date, count: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + count)
}

/** Midnight on the Monday of that week, in the device's time zone. */
export function weekStart(moment: string | Date): Date {
  const date = new Date(moment)
  return addDays(date, -((date.getDay() + 6) % 7))
}

export function isSameDay(a: string | Date, b: string | Date): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString()
}
