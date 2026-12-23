import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { FIELD_SCALES, RoutesField, type FieldScale } from '@/components/route-ribbon'
import { buttonClass, inputClass, LinkButton } from '@/components/ui'
import { Workspace } from '@/components/workspace'
import { ROUTE_MECHANISMS, STEP_CATEGORIES, STUDY_LEVELS } from '@/domain/enums'
import type { RouteMechanism, StudyLevel } from '@/domain/enums'
import { isLocale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { getDictionary } from '@/i18n/get-dictionary'
import { countryName } from '@/lib/country-name'
import { CATEGORY_STYLE } from '@/renderer'
import {
  availableFilters,
  searchRoutes,
  type RouteSearchFilters,
  type RouteSummary,
} from '@/server/routes/read'

/**
 * Route search: a form that submits with GET and a field of routes on one time axis.
 *
 * Everything the reader can change is in the address, so a search can be shared and works with
 * JavaScript off. There is no session read in this file. The query is awaited rather than
 * streamed, because a streamed page never fills in without a script.
 */
export const dynamic = 'force-dynamic'

type SearchParams = Record<string, string | string[] | undefined>

const one = (value: string | string[] | undefined): string | undefined =>
  (Array.isArray(value) ? value[0] : value) || undefined

/** Orders a reader can check for themselves on the page. Nothing here counts followers. */
const SORTS = ['newest', 'shortest', 'longest', 'country'] as const
type Sort = (typeof SORTS)[number]

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  return { title: t.meta.searchTitle }
}

export default async function RouteSearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<SearchParams>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)
  const query = await searchParams

  const from = one(query.from)
  const to = one(query.to)
  const intake = one(query.intake)
  const level = STUDY_LEVELS.find((value) => value === one(query.level))
  const mechanism = ROUTE_MECHANISMS.find((value) => value === one(query.mechanism))
  const scale = FIELD_SCALES.find((value) => value === one(query.scale)) ?? 'fit'
  const sort = SORTS.find((value) => value === one(query.sort)) ?? 'newest'

  const filters: RouteSearchFilters = {
    ...(from ? { originCountry: from } : {}),
    ...(to ? { destinationCountry: to } : {}),
    ...(level ? { studyLevel: level } : {}),
    ...(intake ? { intake } : {}),
    ...(mechanism ? { mechanism } : {}),
  }
  const hasFilters = Object.keys(filters).length > 0
  const page = Number.parseInt(one(query.page) ?? '1', 10)
  const [results, options] = await Promise.all([
    searchRoutes(filters, new Date(), page),
    availableFilters(),
  ])

  const views = (
    <>
      <Choices
        label={results.pageCount > 1 ? t.search.sortPageLabel : t.search.sortLabel}
        current={sort}
        choices={SORTS.map((value) => ({
          value,
          label: t.search.sort[value],
          href: hrefWith(query, { sort: value === 'newest' ? null : value }),
        }))}
      />
      <Choices
        label={t.search.scaleLabel}
        current={scale}
        choices={FIELD_SCALES.map((value) => ({
          value,
          label: t.search.scale[value],
          href: hrefWith(query, { scale: value === 'fit' ? null : value }),
        }))}
      />
    </>
  )
  const empty = results.routes.length === 0

  return (
    <Workspace
      sheet
      bar={
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-baseline gap-3">
            <h1 className="text-section font-semibold text-ink-900">{t.search.title}</h1>
            <p className="text-meta text-ink-500" role="status">
              {empty ? null : t.search.resultCount(results.total)}
            </p>
          </div>
          <div className="ml-auto xl:order-last">
            <LinkButton href={`/${locale}/routes/new`} tone="secondary" className="md:min-h-9 md:py-1 md:text-meta">
              {t.contribute.createRoute}
            </LinkButton>
          </div>
          <Filters
            values={{ from, to, level, mechanism }}
            kept={{ scale: scale === 'fit' ? undefined : scale, sort: sort === 'newest' ? undefined : sort }}
            origins={options.origins}
            destinations={options.destinations}
            clearHref={hasFilters ? hrefWith(query, { from: null, to: null, level: null, mechanism: null, intake: null, page: null }) : null}
            dictionary={t}
            views={empty ? null : views}
          />
        </div>
      }
    >
      {empty ? (
        <Empty filters={filters} query={query} dictionary={t} />
      ) : (
        <>
          {/* The key leads on a phone. From a tablet up the sheet's foot is always in view and holds it. */}
          <div className="px-5 pt-3 sm:px-8 md:hidden">
            <StageKey dictionary={t} />
          </div>
          <div className="hidden flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-hairline px-8 py-2.5 md:flex lg:px-10">
            {views}
          </div>
          <RoutesField routes={inOrder(results.routes, sort)} scale={scale} dictionary={t} locale={locale} />
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-hairline px-5 py-3 sm:px-8 lg:px-10">
            <div className="max-md:hidden">
              <StageKey dictionary={t} />
            </div>
            <p className="text-meta text-ink-500">{t.search.flyWindowCaveat}</p>
            <Pagination results={results} query={query} dictionary={t} />
          </div>
        </>
      )}
    </Workspace>
  )
}

/** The same address with some parameters changed, so a choice never drops another one. */
function hrefWith(query: SearchParams, changes: Record<string, string | null>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    const single = one(value)
    if (single && !(key in changes)) params.set(key, single)
  }
  for (const [key, value] of Object.entries(changes)) if (value !== null) params.set(key, value)
  return `?${params.toString()}`
}

/**
 * Orders the rows on this page. The search itself stays newest first and pages by that, so the
 * control names the page whenever there is more than one. Routes with no timing go last.
 */
function inOrder(routes: readonly RouteSummary[], sort: Sort): readonly RouteSummary[] {
  if (sort === 'newest') return routes
  const days = (route: RouteSummary) => route.flyWindow?.estimatedDays
  return [...routes].sort((a, b) => {
    if (sort === 'country') {
      return countryName(a.destinationCountry).localeCompare(countryName(b.destinationCountry))
    }
    const [x, y] = [days(a), days(b)]
    if (x === undefined || y === undefined) return (x === undefined ? 1 : 0) - (y === undefined ? 1 : 0)
    return sort === 'shortest' ? x - y : y - x
  })
}

/** One question with a few answers, each a link. */
function Choices<Value extends FieldScale | Sort>({
  label,
  current,
  choices,
}: {
  label: string
  current: Value
  choices: readonly { value: Value; label: string; href: string }[]
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-x-2 text-meta">
      <span className="text-ink-500">{label}</span>
      {choices.map((choice) => (
        <Link
          key={choice.value}
          href={choice.href}
          aria-current={choice.value === current ? 'true' : undefined}
          className={`vx-press inline-flex min-h-11 items-center rounded-control px-2 md:min-h-8 ${
            choice.value === current
              ? 'bg-brand-50 font-semibold text-brand-900'
              : 'text-ink-700 hover:bg-surface-muted hover:text-ink-900'
          }`}
        >
          {choice.label}
        </Link>
      ))}
    </nav>
  )
}

/**
 * The filters, twice: one row from `md`, and on a phone From and To with the rest folded away.
 * CSS shows one form, so only one is ever submitted.
 */
function Filters({
  values,
  kept,
  origins,
  destinations,
  clearHref,
  dictionary: t,
  views,
}: {
  values: { from?: string; to?: string; level?: StudyLevel; mechanism?: RouteMechanism }
  /** Choices that are not filters and have to survive a new search. */
  kept: Record<string, string | undefined>
  origins: readonly string[]
  destinations: readonly string[]
  clearHref: string | null
  dictionary: Dictionary
  views: React.ReactNode
}) {
  // A country in the address that has no routes is still the one being searched for.
  const countries = (codes: readonly string[], chosen?: string) =>
    [...new Set(chosen === undefined ? codes : [...codes, chosen])]
      .map((code) => ({ value: code, label: countryName(code) }))
      .sort((a, b) => a.label.localeCompare(b.label))
  const selects = {
    from: { label: t.search.origin, value: values.from, options: countries(origins, values.from) },
    to: { label: t.search.destination, value: values.to, options: countries(destinations, values.to) },
    level: {
      label: t.search.studyLevel,
      value: values.level,
      options: STUDY_LEVELS.map((value) => ({ value, label: t.studyLevel[value] })),
    },
    mechanism: {
      label: t.search.mechanism,
      value: values.mechanism,
      options: ROUTE_MECHANISMS.map((value) => ({ value, label: t.routeMechanism[value] })),
    },
  }
  const select = (name: keyof typeof selects, wide: boolean) => (
    <label
      key={name}
      className={wide ? `flex max-w-64 min-w-0 items-center gap-2 text-meta text-ink-500 ${name === 'from' || name === 'to' ? 'flex-[1.4]' : 'flex-1'}` : 'block text-meta font-medium text-ink-900'}
    >
      {selects[name].label}
      <select
        name={name}
        defaultValue={selects[name].value ?? ''}
        className={inputClass(wide ? 'compact' : 'default', wide ? 'mt-0! min-w-0 text-meta' : '')}
      >
        <option value="">{t.search.any}</option>
        {selects[name].options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
  const hidden = Object.entries(kept).map(([name, value]) =>
    value === undefined ? null : <input key={name} type="hidden" name={name} value={value} />,
  )
  const clear = (className: string) =>
    clearHref === null ? null : (
      <Link href={clearHref} className={`inline-flex items-center text-meta text-brand-700 hover:underline ${className}`}>
        {t.search.reset}
      </Link>
    )

  return (
    <>
      <form method="get" aria-label={t.search.filtersLabel} className="hidden w-full items-center gap-3 md:flex lg:gap-4 xl:w-auto xl:flex-1">
        {(['from', 'to', 'level', 'mechanism'] as const).map((name) => select(name, true))}
        {hidden}
        <button type="submit" className={`vx-press ${buttonClass('primary', { size: 'compact' })}`}>
          {t.search.submit}
        </button>
        {clear('min-h-9')}
      </form>

      <form method="get" aria-label={t.search.filtersLabel} className="grid w-full grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-[1fr_1fr_auto] sm:gap-y-1 md:hidden">
        {select('from', false)}
        {select('to', false)}
        {hidden}
        <div className="col-span-2 flex flex-wrap items-start justify-end gap-3 sm:contents">
          <details className="group/more min-w-0 flex-1 open:basis-full sm:col-span-2 sm:row-start-2" open={values.level !== undefined || values.mechanism !== undefined}>
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-meta font-medium text-brand-700">
              <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="transition-transform group-open/more:rotate-90">
                <path d="m4 2.5 4 3.5-4 3.5" />
              </svg>
              {t.search.moreFilters}
            </summary>
            <div className="grid grid-cols-2 gap-3 pb-2">
              {select('level', false)}
              {select('mechanism', false)}
              <div className="col-span-2">{views}</div>
            </div>
          </details>
          {clear('min-h-11')}
          <button type="submit" className={`vx-press sm:col-start-3 sm:row-start-1 sm:self-end ${buttonClass()}`}>
            {t.search.submit}
          </button>
        </div>
      </form>
    </>
  )
}

/** What each colour is, on one line, with the same icons the bands carry. */
function StageKey({ dictionary: t }: { dictionary: Dictionary }) {
  return (
    <ul aria-label={t.search.keyLabel} className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {STEP_CATEGORIES.map((category) => (
        <li key={category} className="flex items-center gap-1.5 text-meta text-ink-700">
          <span
            aria-hidden="true"
            className="flex size-5 items-center justify-center rounded-xs"
            style={{ backgroundColor: CATEGORY_STYLE[category].line }}
          >
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="var(--color-surface)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={CATEGORY_STYLE[category].icon} />
            </svg>
          </span>
          {t.stepCategoryShort[category]}
        </li>
      ))}
    </ul>
  )
}

/** Says which filters matched nothing, and which one to take off to see routes again. */
async function Empty({
  filters,
  query,
  dictionary: t,
}: {
  filters: RouteSearchFilters
  query: SearchParams
  dictionary: Dictionary
}) {
  // Keyed by address parameter. `rest` is the same search with that one filter taken off.
  const { originCountry, destinationCountry, studyLevel, intake, mechanism } = filters
  const active = Object.entries({
    from: { label: t.search.origin, name: originCountry && countryName(originCountry), rest: { ...filters, originCountry: undefined } },
    to: { label: t.search.destination, name: destinationCountry && countryName(destinationCountry), rest: { ...filters, destinationCountry: undefined } },
    level: { label: t.search.studyLevel, name: studyLevel && t.studyLevel[studyLevel], rest: { ...filters, studyLevel: undefined } },
    mechanism: { label: t.search.mechanism, name: mechanism && t.routeMechanism[mechanism], rest: { ...filters, mechanism: undefined } },
    intake: { label: t.search.intake, name: intake, rest: { ...filters, intake: undefined } },
  }).flatMap(([param, { label, name, rest }]) => (name === undefined ? [] : [{ param, label, name, rest }]))
  // One query per active filter, five at most, and only when a search found nothing.
  const without = await Promise.all(
    active.map(async ({ param, name, rest }) => ({ param, name, total: (await searchRoutes(rest)).total })),
  )
  const useful = without.filter(({ total }) => total > 0)

  return (
    <div className="mx-auto w-full max-w-prose px-5 py-16 text-center sm:px-8 md:py-24">
      <h2 className="text-section font-semibold text-ink-900">
        {active.length === 0 ? t.search.emptyTitleNoFilters : t.search.emptyTitle}
      </h2>
      {active.length === 0 ? null : (
        <>
          <p className="mt-2 text-body text-ink-700">
            {active.map(({ label, name }) => `${label}: ${name}`).join(' · ')}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {useful.map(({ param, name, total }) => (
              <LinkButton key={param} href={hrefWith(query, { [param]: null, page: null })} tone="secondary">
                {t.search.withoutFilter(name, t.search.resultCount(total))}
              </LinkButton>
            ))}
            {useful.length > 0 ? null : (
              <LinkButton href="?" tone="secondary">
                {t.search.showAll}
              </LinkButton>
            )}
          </div>
        </>
      )}
    </div>
  )
}

/** Page links. Every page is an address, and each one keeps the filters, sort and scale. */
function Pagination({
  results,
  query,
  dictionary: t,
}: {
  results: Awaited<ReturnType<typeof searchRoutes>>
  query: SearchParams
  dictionary: Dictionary
}) {
  const { page, pageCount } = results
  if (pageCount <= 1) return null
  const link = (to: number, label: string) => (
    <Link
      href={hrefWith(query, { page: to === 1 ? null : String(to) })}
      className="vx-press inline-flex min-h-11 items-center rounded-control px-2 font-medium text-brand-700 hover:bg-surface-muted md:min-h-8"
    >
      {label}
    </Link>
  )
  return (
    <nav aria-label={t.search.pagination} className="ml-auto flex flex-wrap items-center gap-x-2 text-meta">
      {page > 1 ? link(1, t.search.firstPage) : null}
      {page > 1 ? link(page - 1, t.search.previousPage) : null}
      <span className="px-1 text-ink-700">{t.search.pageOf(page, pageCount)}</span>
      {page < pageCount ? link(page + 1, t.search.nextPage) : null}
      {page < pageCount ? link(pageCount, t.search.lastPage) : null}
    </nav>
  )
}
