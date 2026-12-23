const names = new Intl.DisplayNames(['en'], { type: 'region' })

/** "DE" to "Germany". An unassigned code comes back as it was stored. */
export function countryName(code: string): string {
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}
