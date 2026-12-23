import { ContributorLink } from '@/components/ui'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { dayLabel } from '@/lib/day-label'
import type { HistoryEntry } from '@/server/routes/read'

/** Longer than this and a value is shown as two lines that open. */
const LONG_VALUE = 170

/** What was edited, in words. A field is named by its category. */
function subjectOf(entry: HistoryEntry, t: Dictionary): string {
  if (entry.kind !== 'field') return t.route.historyKind[entry.kind]
  if (entry.ownName) return entry.ownName
  const categories: Readonly<Record<string, string>> = t.fieldCategory
  return categories[entry.subject] ?? t.route.historyKind.field
}

/**
 * The revision ledger: one row per revision under the day it was made (FR-31). Revisions made in
 * one sitting share a reason, so the reason is printed when it changes, not on every row.
 */
export function RouteHistoryList({
  entries,
  locale,
  dictionary: t,
}: {
  entries: readonly HistoryEntry[]
  locale: string
  dictionary: Dictionary
}) {
  const days = new Map<string, HistoryEntry[]>()
  for (const entry of entries) {
    const day = dayLabel(entry.createdAt)
    days.set(day, [...(days.get(day) ?? []), entry])
  }

  return [...days].map(([day, rows]) => (
    <section key={day} className="@container mt-8">
      <h3 className="vx-glass sticky top-(--shell-header) z-10 -mx-3 rounded-control px-3 py-2 text-body font-semibold text-ink-900">
        {day}
      </h3>
      <ol className="mt-1 divide-y divide-hairline">
        {rows.map((entry, i) => {
          const reason = entry.reason === rows[i - 1]?.reason ? null : entry.reason
          return (
            <li
              key={entry.id}
              className="grid gap-x-6 gap-y-0.5 py-2.5 text-meta @2xl:grid-cols-[10rem_minmax(0,1fr)_auto]"
            >
              <p className="text-ink-500">{subjectOf(entry, t)}</p>
              <div className="min-w-0 max-w-prose">
                {entry.value.length <= LONG_VALUE ? (
                  <p className="text-ink-900">{entry.value}</p>
                ) : (
                  <details className="group">
                    <summary className="cursor-pointer list-none rounded-control text-ink-900">
                      <span className="line-clamp-2 group-open:line-clamp-none">{entry.value}</span>
                      <span className="text-brand-700 underline underline-offset-2 group-open:hidden">
                        {t.route.historyFull}
                      </span>
                    </summary>
                  </details>
                )}
                {reason === null ? null : <p className="mt-0.5 text-ink-500">{reason}</p>}
              </div>
              {entry.authorHandle === null ? null : (
                <p>
                  <ContributorLink handle={entry.authorHandle} locale={locale} />
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  ))
}
