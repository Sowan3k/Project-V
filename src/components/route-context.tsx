import Link from 'next/link'
import type { ReactNode } from 'react'

import { CountryFlag } from '@/components/country-flag'
import { GridRegion, PAGE_GUTTER, PageCanvas, PageGrid } from '@/components/layout'
import { LifecycleNote, MergedNotice } from '@/components/lifecycle'
import { FlyWindowNote } from '@/components/route-shared'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { countryName } from '@/lib/country-name'
import type { RouteDetail } from '@/server/routes/read'

export type RouteTab = 'overview' | 'history' | 'journey' | 'changes'

/**
 * The bar over every view of a route: its name, its facts and its views. The views are real
 * addresses, so changing one never loses the route (CLAUDE.md §7.1).
 */
export function RouteBar({
  route,
  dictionary: t,
  locale,
  tab,
  actions,
}: {
  route: RouteDetail
  dictionary: Dictionary
  locale: string
  tab: RouteTab
  /** Controls for this view only, shown at the end of the row of views. */
  actions?: ReactNode
}) {
  const base = `/${locale}/routes/${route.slug}`
  const name = t.route.betweenCountries(
    countryName(route.originCountry),
    countryName(route.destinationCountry),
  )
  const tabs: { id: RouteTab; label: string; href: string }[] = [
    { id: 'overview', label: t.route.tabOverview, href: base },
    { id: 'changes', label: t.changes.tab, href: `${base}/changes` },
    { id: 'history', label: t.route.tabHistory, href: `${base}/history` },
    { id: 'journey', label: t.journey.tab, href: `${base}/journey` },
  ]

  return (
    <div
      data-route-bar
      className="relative flex flex-wrap items-end justify-between gap-x-8 gap-y-1"
    >
      <div className="flex min-w-0 items-center gap-4">
        <span className="max-sm:hidden">
          <CountryFlag code={route.destinationCountry} size={36} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-4">
            <h1
              className={`text-section font-semibold text-balance text-ink-900 ${actions === undefined ? '' : 'max-sm:pr-32'}`}
            >
              {name}
            </h1>
            {route.title === name ? null : <p className="text-meta text-ink-700">{route.title}</p>}
          </div>
          <ul className="flex flex-wrap items-baseline gap-x-4 text-meta text-ink-700">
            <li>
              {t.route.stageCount(route.stepCount)}
              {route.flyWindow === null
                ? ''
                : `, ${t.route.durationShort(route.flyWindow.estimatedDays)}`}
            </li>
            <li className="text-balance">
              <FlyWindowNote window={route.flyWindow} dictionary={t} />
            </li>
            <li>
              {t.routeLifecycle[route.lifecycleState]}.{' '}
              <Link
                href={`${base}#route-standing`}
                className="text-brand-700 underline decoration-hairline underline-offset-2 transition-colors hover:text-brand-900 hover:decoration-current max-lg:py-2"
              >
                {t.route.checkFirst}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="-mb-2.5 flex max-w-full flex-1 flex-wrap items-center justify-between gap-x-6 xl:flex-none">
        <nav aria-label={t.route.tabsLabel} className="-mx-2 flex">
          {tabs.map((entry) => {
            const active = entry.id === tab
            return (
              <Link
                key={entry.id}
                href={entry.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center border-b-2 px-2 text-body whitespace-nowrap transition-colors max-[22rem]:text-meta sm:px-3 ${
                  active
                    ? 'border-brand-700 font-medium text-brand-900'
                    : 'border-transparent text-ink-700 hover:border-control hover:text-ink-900 active:text-brand-900'
                }`}
              >
                {entry.label}
              </Link>
            )
          })}
        </nav>
        {/* On a phone they sit beside the name, so the bar stays three lines and a row. */}
        {actions === undefined ? null : (
          <div className="max-sm:absolute max-sm:top-0 max-sm:right-0 sm:mb-1.5">{actions}</div>
        )}
      </div>
    </div>
  )
}

/** Notices about the whole route: its standing where that needs a sentence, and a merge. */
export function RouteNotices({
  route,
  dictionary: t,
  locale,
}: {
  route: RouteDetail
  dictionary: Dictionary
  locale: string
}) {
  return (
    <>
      <LifecycleNote state={route.lifecycleState} dictionary={t} />
      <MergedNotice route={route} locale={locale} dictionary={t} />
    </>
  )
}

/** The bar over an ordinary scrolling page, for the views that are lists and not a field. */
export function RouteContext({
  route,
  dictionary: t,
  locale,
  tab,
  rail,
  wide,
  children,
}: {
  route: RouteDetail
  dictionary: Dictionary
  locale: string
  tab: RouteTab
  rail?: ReactNode
  /** Content that needs the whole canvas, such as two routes side by side. */
  wide?: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <div className={`border-b border-hairline bg-surface py-2.5 ${PAGE_GUTTER}`}>
        <RouteBar route={route} dictionary={t} locale={locale} tab={tab} />
      </div>
      <PageCanvas className="py-8">
        <RouteNotices route={route} dictionary={t} locale={locale} />
        {wide === undefined ? null : <div className="mb-8">{wide}</div>}
        {rail === undefined ? (
          children
        ) : (
          <PageGrid>
            <GridRegion span={8} tablet={4}>
              {children}
            </GridRegion>
            <GridRegion span={4} tablet={2}>
              {rail}
            </GridRegion>
          </PageGrid>
        )}
      </PageCanvas>
    </>
  )
}
