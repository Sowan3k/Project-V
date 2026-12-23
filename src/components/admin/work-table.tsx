import type { ReactNode } from 'react'

import { TabNav } from '@/components/ui'
import type { Dictionary } from '@/i18n/dictionaries/en'

/** The head both moderation queues share: which queue, what order it is in, and the other one. */
export function QueueHead({
  current,
  locale,
  dictionary: t,
  action,
}: {
  current: 'reports' | 'routes'
  locale: string
  dictionary: Dictionary
  /** A control that acts on the whole queue. */
  action?: ReactNode
}) {
  return (
    <>
      <h1 className="text-title font-semibold tracking-tight text-ink-900">
        {current === 'reports' ? t.admin.title : t.admin.routesTitle}
      </h1>
      <TabNav
        label={t.admin.tabsLabel}
        tabs={[
          {
            href: `/${locale}/admin/reports`,
            label: t.admin.title,
            current: current === 'reports',
          },
          {
            href: `/${locale}/admin/routes`,
            label: t.admin.routesTitle,
            current: current === 'routes',
          },
        ]}
      />
      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-12 gap-y-4">
        <p className="max-w-prose text-meta text-ink-700">
          {current === 'reports' ? t.admin.lede : t.admin.routesLede}
        </p>
        {action}
      </div>
    </>
  )
}

/**
 * A table of work: one surface, a header that stays in view, and rows that become stacked
 * blocks when the table is too narrow for columns. Each row is a `WorkRow`.
 */
export function WorkTable({
  label,
  columns,
  children,
}: {
  label: string
  columns: readonly { readonly label: string; readonly className?: string }[]
  children: ReactNode
}) {
  return (
    <div className="@container mt-6 overflow-clip rounded-panel border border-hairline bg-surface shadow-panel">
      <table
        aria-label={label}
        className="block w-full border-separate border-spacing-0 text-left text-meta text-ink-700 @3xl:table @3xl:table-fixed"
      >
        <thead className="hidden @3xl:table-header-group">
          <tr>
            {columns.map((column) => (
              <th
                key={column.label}
                scope="col"
                className={`vx-glass sticky top-(--shell-header) z-10 border-b border-hairline px-4 py-2.5 font-medium text-ink-700 ${column.className ?? ''}`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        {children}
      </table>
    </div>
  )
}

/** One item, with an optional second line that a `details` in its cells opens. */
export function WorkRow({ children, more }: { children: ReactNode; more?: ReactNode }) {
  return (
    <tbody className="group/row block border-hairline [thead+&]:border-t-0 @max-3xl:border-t @3xl:table-row-group">
      <tr className="flex flex-wrap py-3 transition-colors hover:bg-brand-50 @3xl:table-row @3xl:py-0">
        {children}
      </tr>
      {more === undefined ? null : (
        <tr className="hidden group-has-[details[open]]/row:block @3xl:group-has-[details[open]]/row:table-row">
          {more}
        </tr>
      )}
    </tbody>
  )
}

/** A cell. Below table width a labelled cell carries its column name and shares a line. */
export function WorkCell({
  label,
  className = '',
  children,
}: {
  label?: string
  className?: string
  children: ReactNode
}) {
  return (
    <td
      className={`block px-4 py-1 align-top ${label === undefined ? '@max-3xl:w-full' : '@max-3xl:pr-0'} @3xl:table-cell @3xl:py-3 @3xl:group-not-first-of-type/row:border-t @3xl:border-hairline ${className}`}
    >
      {label === undefined ? null : <span className="mr-2 text-ink-500 @3xl:hidden">{label}</span>}
      {children}
    </td>
  )
}

/** Exact to the minute, because a burst of reports and a month of them are different things. */
export function Moment({ at }: { at: Date }) {
  const iso = at.toISOString()
  return (
    <time dateTime={iso} className="tabular-nums">
      {momentText(at)}
    </time>
  )
}

export function momentText(at: Date): string {
  return `${at.toISOString().slice(0, 16).replace('T', ' ')} UTC`
}
