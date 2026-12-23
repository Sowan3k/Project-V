import Link from 'next/link'
import type { CSSProperties } from 'react'

import { CountryFlag } from '@/components/country-flag'
import { FieldViewport } from '@/components/field-viewport'
import { Sortable } from '@/components/sortable'
import type { FlyWindow } from '@/domain/fly-window'
import { buildTimeline } from '@/domain/graph/order'
import type { GraphStep, RouteGraph } from '@/domain/graph/types'
import { RECENT_ACTIVITY_WINDOW_DAYS, snapshotCautions } from '@/domain/trust'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { levelName, mechanismName } from '@/i18n/own-names'
import { countryName } from '@/lib/country-name'
import { layout, Ribbon, RIBBON_NARROW } from '@/renderer'
import type { RibbonSignals, RouteSummary } from '@/server/routes/read'

import { rendererStrings } from './route-shared'

/** How far the time axis is stretched. Only `fit` keeps every route whole on the screen. */
export const FIELD_SCALES = ['fit', 'quarters', 'months'] as const
export type FieldScale = (typeof FIELD_SCALES)[number]

/** The month every duration in words is rounded to, so a band ends where its words say. */
const DAYS_PER_MONTH = 30
/** The ribbon gives a stage nobody has timed this much room, drawn hollow. */
const UNTIMED_DAYS = 14
const REM_PER_MONTH: Record<FieldScale, number> = {
  fit: 0,
  quarters: 2.75,
  months: 5.5,
}

/* The name column and the time area, written once so the axis, the rows and the lines agree. */
const NAME = 'pr-5 sm:pr-8 md:w-(--name) md:pr-4'
const TIME = 'pl-5 pr-8 sm:pl-8 md:flex-1 md:pl-0 lg:pr-12'
const LINES = 'left-(--name) right-8 lg:right-12'
/* Below `md` the name is a full line above its band, and stays put while the band is panned. */
const PINNED = 'sticky left-0 z-10 w-dvw shrink-0'

/**
 * Routes on one shared time axis, one thin row each.
 *
 * Every band starts at month 0 and is drawn to the same scale, so a longer route is longer on
 * the screen. The order is the caller's: nothing here sorts or ranks.
 */
export function RoutesField({
  routes,
  scale,
  dictionary: t,
  locale,
}: {
  routes: readonly RouteSummary[]
  scale: FieldScale
  dictionary: Dictionary
  locale: string
}) {
  const scaleDays = Math.max(1, ...routes.map((route) => drawnDays(route.graph)))
  const months = scaleDays / DAYS_PER_MONTH
  const timed = routes.some((route) => route.flyWindow !== null)
  const ticks = timed ? axisTicks(months, scale) : []
  const pans = scale !== 'fit'
  const area: CSSProperties = pans
    ? { minWidth: `${(months * REM_PER_MONTH[scale]).toFixed(1)}rem` }
    : {}

  // Two routes to one country need their own titles to be told apart. One does not.
  const perCountry = new Map<string, number>()
  for (const { destinationCountry: to } of routes) perCountry.set(to, (perCountry.get(to) ?? 0) + 1)

  return (
    <FieldViewport
      label={t.search.fieldLabel}
      // Where the workspace is not locked to the window, a field at fit has nothing to pan, so
      // the page itself scrolls and the axis pins to the site header.
      className={`flex-1 md:[--name:clamp(19.5rem,29vw,25rem)] ${
        pans
          ? '[@media(width<48rem)_or_(height<32rem)]:h-[75dvh] [@media(width<48rem)_or_(height<32rem)]:flex-none'
          : '[@media(width<48rem)_or_(height<32rem)]:[&>[data-field-view]]:overflow-visible'
      }`}
    >
      <div className="w-max min-w-full shrink-0 self-start">
        {timed ? (
          <div
            className={`vx-glass sticky z-20 border-b border-hairline md:flex ${pans ? 'top-0' : 'top-0 [@media(width<48rem)_or_(height<32rem)]:top-(--shell-header)'}`}
          >
            <div
              className={`${NAME} ${pans ? PINNED : 'shrink-0'} flex items-end pt-2 pl-5 text-meta text-ink-700 sm:pl-8 md:py-2 lg:pl-10`}
            >
              {pans ? <Glass className="inset-y-0" /> : null}
              {t.search.axisLabel}
            </div>
            <div className={TIME} style={area}>
              <div className="relative h-7 md:h-9" aria-hidden="true">
                {ticks.map((tick) => (
                  <span
                    key={tick.month}
                    className={`absolute bottom-1 text-micro tabular-nums md:bottom-2 ${tick.month === 0 ? '' : '-translate-x-1/2'} ${tick.month % 12 === 0 ? 'font-semibold text-ink-900' : 'text-ink-500'} ${tick.wide ? 'max-md:hidden' : ''}`}
                    style={{ left: `${tick.at}%` }}
                  >
                    {tick.month}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div className="relative">
          <Marks ticks={ticks} className={`max-md:hidden ${LINES}`} />
          {/* Pointing at one route quiets the others, so it can be followed across the axis. */}
          <Sortable>
            <ul className="relative [&:not(:has([data-sorting])):has(>li_:focus-visible)>li:not(:hover,:focus-within)]:opacity-75 [@media(hover:hover)]:[&:not(:has([data-sorting])):has(>li:hover)>li:not(:hover,:focus-within)]:opacity-75">
              {routes.map((route, index) => (
                <RouteRibbon
                  key={route.id}
                  route={route}
                  dictionary={t}
                  locale={locale}
                  index={index}
                  scaleDays={scaleDays}
                  scale={scale}
                  area={area}
                  ticks={ticks}
                  titled={(perCountry.get(route.destinationCountry) ?? 0) > 1}
                />
              ))}
            </ul>
          </Sortable>
        </div>
      </div>
    </FieldViewport>
  )
}

/** One route: where it goes, how long it takes, how far to rely on it, and its band. */
export function RouteRibbon({
  route,
  dictionary: t,
  locale,
  index = 0,
  scaleDays,
  scale = 'fit',
  area,
  ticks = [],
  titled = false,
}: {
  route: RouteSummary
  dictionary: Dictionary
  locale: string
  index?: number
  /** Length of the shared axis. Left out, the band fills its own row. */
  scaleDays?: number
  scale?: FieldScale
  area?: CSSProperties
  /** On a phone the month lines run behind the band only, clear of the words around it. */
  ticks?: readonly Tick[]
  /** Show the route's own title and intake as well as its destination. */
  titled?: boolean
}) {
  const pans = scale !== 'fit'
  const country = countryName(route.destinationCountry)
  const names = pans && scaleDays !== undefined ? stageNames(route.graph, scaleDays, scale) : []
  const longest = longestStage(route)
  // The intake is a detail: it shows when it tells two routes apart, or when there is room.
  const facts = [
    ...(longest === null
      ? []
      : [
          t.search.longestStage(
            longest.label,
            t.route.durationShort(longest.typicalDurationDays ?? 0),
          ),
        ]),
    ...(route.flyWindow === null
      ? []
      : [t.search.flyWindowShort(...windowMonths(route.flyWindow, locale))]),
    ...(route.flyWindow?.partialTiming === true ? [t.search.partialTiming] : []),
    ...(route.intake === null || !(titled || pans) ? [] : [`${t.search.intake}: ${route.intake}`]),
    ...signalLines(route.signals, t),
  ]

  return (
    <li
      data-sort-row
      className="flex border-b border-hairline transition-opacity duration-150 max-md:bg-surface"
    >
      <button
        type="button"
        data-sort-handle
        aria-label={t.search.moveRow(route.title)}
        title={t.search.moveRowHint}
        className="vx-script sticky left-0 z-20 -mr-10 flex w-10 shrink-0 md:-mr-8 md:w-8 lg:-mr-10 lg:w-10 items-center justify-center text-ink-500 hover:text-ink-900 focus-visible:-outline-offset-2 active:text-brand-700 max-md:h-14 md:self-stretch"
      >
        <svg viewBox="0 0 8 14" width="8" height="14" fill="currentColor" aria-hidden="true">
          <path d="M1 1h2v2H1zm4 0h2v2H5zM1 6h2v2H1zm4 0h2v2H5zM1 11h2v2H1zm4 0h2v2H5z" />
        </svg>
      </button>
      <Link
        href={`/${locale}/routes/${route.slug}`}
        className="group block min-w-0 flex-1 py-3 focus-visible:-outline-offset-2 md:flex md:min-h-28 md:items-center"
      >
        <div
          className={`pl-10 md:pl-8 lg:pl-10 ${NAME} ${pans ? `${PINNED} md:self-stretch md:content-center` : 'shrink-0 max-md:w-0 max-md:min-w-full'}`}
        >
          {pans ? <Glass className="-inset-y-3" /> : null}
          <div className="mb-1 flex items-center justify-between gap-x-3 md:max-xl:block">
            <h2 className="flex items-center gap-2.5 text-panel font-semibold text-ink-900 group-hover:text-brand-700 group-hover:underline group-active:text-brand-900">
              <CountryFlag code={route.destinationCountry} size={20} />
              {country}
            </h2>
            <p
              className={`shrink-0 text-meta tabular-nums ${route.flyWindow === null ? 'text-ink-500' : 'font-medium text-ink-900'}`}
            >
              {route.flyWindow === null
                ? t.route.timingUnknown
                : t.route.durationShort(route.flyWindow.estimatedDays)}
            </p>
          </div>
          {titled ? <p className="text-meta text-ink-700">{route.title}</p> : null}
          <p className="text-meta text-ink-700">
            {[
              levelName(route, t),
              mechanismName(route, t),
              t.route.stepCount(route.stepCount),
            ]
              .filter((part) => part !== null)
              .join(' · ')}
          </p>
          <p className="text-micro text-ink-500">
            <span>{t.routeLifecycle[route.trust.lifecycleState]}</span>
            {/* The same cautions the route page starts from, so a row is never calmer than it. */}
            {snapshotCautions(route.trust).length === 0 ? null : (
              <>
                {' · '}
                <span>{t.trust.cautionLabel}</span>
              </>
            )}
          </p>
        </div>

        <div className={`max-md:mt-2 ${TIME}`} style={area}>
          {/* Takes its width from the axis, never from the words in it. */}
          <div className="w-0 min-w-full">
            <div className="relative">
              <Marks ticks={ticks} className="inset-x-0 md:hidden" />
              <div className="vx-draw-across relative" style={{ '--i': index } as CSSProperties}>
                <Ribbon graph={route.graph} strings={rendererStrings(t)} scaleDays={scaleDays} />
              </div>
            </div>
            {names.length === 0 ? null : (
              <div className="relative mt-1 h-5" aria-hidden="true">
                {names.map((name) => (
                  <span
                    key={name.id}
                    className="absolute border-l border-control bg-surface px-1.5 text-micro whitespace-nowrap text-ink-900"
                    style={{ left: `${name.at}%` }}
                  >
                    {name.label}
                  </span>
                ))}
              </div>
            )}
            {facts.length === 0 ? null : (
              <p
                className={`mt-1.5 flex flex-wrap gap-x-5 text-micro text-ink-700 ${pans ? 'sticky left-5 w-max max-w-[calc(100dvw-3rem)] sm:left-8 md:left-(--name) md:max-w-[calc(100dvw-var(--name)-3rem)]' : ''}`}
              >
                {facts.map((fact) => (
                  <span key={fact} className="bg-surface">
                    {fact}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
      </Link>
    </li>
  )
}

interface Tick {
  readonly month: number
  /** Percent along the axis. */
  readonly at: number
  /** Only drawn where the axis is wide. */
  readonly wide: boolean
}

/** The month lines. Every twelfth is darker. */
function Marks({ ticks, className }: { ticks: readonly Tick[]; className: string }) {
  return (
    <div className={`pointer-events-none absolute inset-y-0 ${className}`} aria-hidden="true">
      {ticks.map((tick) => (
        <span
          key={tick.month}
          className={`absolute inset-y-0 border-l ${tick.month % 12 === 0 ? 'border-control/50' : 'border-hairline/70'} ${tick.wide ? 'max-md:hidden' : ''}`}
          style={{ left: `${tick.at}%` }}
        />
      ))}
    </div>
  )
}

/** The pane a pinned name sits on while its band slides underneath, as tall as its row. */
function Glass({ className }: { className: string }) {
  return <span className={`vx-glass absolute inset-x-0 -z-10 max-md:hidden ${className}`} aria-hidden="true" />
}

/** How many days the ribbon draws, which is what the axis has to cover. */
function drawnDays(graph: RouteGraph): number {
  return buildTimeline({
    ...graph,
    steps: graph.steps.map((step) => ({
      ...step,
      typicalDurationDays: Math.max(1, step.typicalDurationDays ?? UNTIMED_DAYS),
    })),
  }).totalDays
}

/**
 * Names under the band once there is room for them, longest stage first, so zooming in says more
 * and nothing is ever written over anything else.
 */
function stageNames(graph: RouteGraph, scaleDays: number, scale: FieldScale) {
  const frame = layout(graph, RIBBON_NARROW, scaleDays)
  const rem = (scaleDays / DAYS_PER_MONTH) * REM_PER_MONTH[scale]
  const placed: {
    id: string
    label: string
    at: string
    from: number
    to: number
  }[] = []
  for (const node of [...frame.nodes].sort((a, b) => b.width - a.width || a.ordinal - b.ordinal)) {
    const from = (node.station.x / frame.width) * rem
    const to = from + node.step.label.length * 0.46 + 1
    if (to > rem || placed.some((other) => from < other.to && other.from < to)) continue
    placed.push({
      id: node.step.id,
      label: node.step.label,
      at: ((from / rem) * 100).toFixed(3),
      from,
      to,
    })
  }
  return placed
}

/** The one stage that takes more than a third of the route, if there is one. */
function longestStage(route: RouteSummary): GraphStep | null {
  if (route.flyWindow === null) return null
  const days = (step: GraphStep): number => (step.archived ? 0 : (step.typicalDurationDays ?? 0))
  const longest = [...route.graph.steps].sort((a, b) => days(b) - days(a)).at(0)
  if (longest === undefined || days(longest) * 3 <= route.flyWindow.estimatedDays) return null
  return longest
}

/**
 * Month marks. At fit the step is the smallest that leaves room to read the numbers, and marks
 * that only fit on a wider screen are flagged for CSS to hide on a phone.
 */
function axisTicks(months: number, scale: FieldScale): readonly Tick[] {
  const steps = [1, 3, 6, 12, 24]
  const fits = (count: number) => steps.find((step) => months / step <= count) ?? 24
  const step = scale === 'months' ? 1 : scale === 'quarters' ? 3 : fits(14)
  const phoneStep = scale === 'fit' ? Math.max(step, fits(7)) : step
  return Array.from({ length: Math.floor(months / step) + 1 }, (_, i) => ({
    month: i * step,
    at: Number((((i * step) / months) * 100).toFixed(3)),
    wide: (i * step) % phoneStep !== 0,
  }))
}

/** Always two months, never one date. */
function windowMonths(window: FlyWindow, locale: string): [string, string] {
  const format = new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const label = (at: FlyWindow['from']) =>
    format.format(new Date(Date.UTC(at.year, at.month - 1, 1)))
  return [label(window.from), label(window.to)]
}

/** Two facts, silent at zero. Neither one orders anything. */
function signalLines(signals: RibbonSignals, t: Dictionary): string[] {
  return [
    ...(signals.followerCount === 0 ? [] : [t.route.ribbonFollowers(signals.followerCount)]),
    ...(signals.recentAnnouncedChanges === 0
      ? []
      : [t.route.ribbonRecentChanges(signals.recentAnnouncedChanges, RECENT_ACTIVITY_WINDOW_DAYS)]),
  ]
}
