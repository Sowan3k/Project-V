import Link from 'next/link'
import type { ReactNode } from 'react'

import { PAGE_GUTTER } from '@/components/layout'

/**
 * One screen: a thin bar, a field, and a panel for whatever is open. Nothing opens further down
 * a page, so the route never leaves the screen. Where the panel docks follows the shape of the
 * window (see `.vx-workspace` in globals.css).
 *
 * On a phone there is room for one of the two. With something open the panel is the page and
 * `closeHref` returns to the route; with nothing open the route is the page.
 */
export function Workspace({
  bar,
  children,
  panel,
  panelLabel,
  open = false,
  sheet = false,
}: {
  bar: ReactNode
  /** The field. */
  children: ReactNode
  panel?: ReactNode
  panelLabel?: string
  /** True when the reader opened something, as opposed to the panel's resting content. */
  open?: boolean
  /** True for rows and tables, which are read on a sheet and not on the moving ground. */
  sheet?: boolean
}) {
  return (
    <div className="vx-workspace flex flex-col">
      <div className={`relative z-20 border-b border-hairline bg-surface py-2.5 ${PAGE_GUTTER} ${open ? 'max-md:hidden' : ''}`}>
        {bar}
      </div>
      <div className="vx-workspace-body flex min-h-0 flex-1 flex-col">
        <div className={`vx-workspace-field flex min-h-0 min-w-0 flex-1 flex-col ${sheet ? 'vx-workspace-sheet bg-surface' : ''} ${open ? 'max-md:hidden' : ''}`}>{children}</div>
        {panel === undefined ? null : (
          <aside
            aria-label={panelLabel}
            className={`vx-workspace-panel vx-glass @container max-md:border-t max-md:border-hairline ${open ? 'vx-panel-in' : ''}`}
          >
            {panel}
          </aside>
        )}
      </div>
    </div>
  )
}

/** The head of a docked panel: what is open, one line about it, and the way back. */
export function PanelHead({
  title,
  meta,
  closeHref,
  closeLabel,
}: {
  title: ReactNode
  meta?: ReactNode
  closeHref?: string
  closeLabel?: string
}) {
  return (
    <div className="vx-glass sticky top-0 z-10 flex items-start gap-3 border-b border-hairline px-5 py-3 max-md:top-(--shell-header)">
      <div className="min-w-0 flex-1">
        <h2 className="text-panel font-semibold text-balance text-ink-900">{title}</h2>
        {meta === undefined ? null : <p className="mt-0.5 text-meta text-ink-500">{meta}</p>}
      </div>
      {closeHref === undefined ? null : (
        <Link
          href={closeHref}
          aria-label={closeLabel}
          title={closeLabel}
          className="-mr-2 flex size-11 shrink-0 items-center justify-center vx-press rounded-control text-ink-700 hover:bg-surface-muted"
        >
          <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </Link>
      )}
    </div>
  )
}
