const days = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "5 September 2026", read in UTC like every stored date. */
export function dayLabel(date: Date): string {
  return days.format(date)
}
