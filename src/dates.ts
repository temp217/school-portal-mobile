/** Days are yyyy-mm-dd, like in the backend. Nigeria is always one hour ahead of UTC, with no summer time. */
const LAGOS = 60 * 60 * 1000
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const today = () => new Date(Date.now() + LAGOS).toISOString().slice(0, 10)

export function dayText(day: string) {
  const date = new Date(`${day}T00:00:00Z`)
  return `${DAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]!.slice(0, 3)} ${date.getUTCFullYear()}`
}

export function timeText(moment: string) {
  const date = new Date(new Date(moment).getTime() + LAGOS)
  const hour = date.getUTCHours()
  return `${hour % 12 || 12}:${String(date.getUTCMinutes()).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`
}

export function momentText(moment: string) {
  const day = new Date(new Date(moment).getTime() + LAGOS).toISOString().slice(0, 10)
  return `${day === today() ? 'Today' : dayText(day)}, ${timeText(moment)}`
}

/** The days of a month in rows of seven, starting on Monday. Null is an empty place. */
export function weeksOf(year: number, month: number) {
  const before = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells: (string | null)[] = [
    ...Array<null>(before).fill(null),
    ...Array.from({ length: count }, (_, i) => new Date(Date.UTC(year, month, i + 1)).toISOString().slice(0, 10)),
  ]
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
}
