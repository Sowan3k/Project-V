import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CountryFlag } from '@/components/country-flag'
import { HowItWorksStrip } from '@/components/how-it-works'
import { PageCanvas } from '@/components/layout'
import { rendererStrings } from '@/components/route-shared'
import { buttonClass, FormField, inputClass } from '@/components/ui'
import { STUDY_LEVELS } from '@/domain/enums'
import { estimatedDurationDays } from '@/domain/fly-window'
import { isLocale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { levelName, mechanismName } from '@/i18n/own-names'
import { getDictionary } from '@/i18n/get-dictionary'
import { countryName } from '@/lib/country-name'
import { Ribbon } from '@/renderer'
import { availableFilters, searchRoutes, type RouteSummary } from '@/server/routes/read'

/**
 * Landing: choose a destination, or read every route against one time axis. Nothing here needs
 * an account or reads a session.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)
  const [results, options] = await Promise.all([searchRoutes(), availableFilters()])
  const destinations = options.destinations
    .map((code) => ({ code, name: countryName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <>
      <section className="vx-hero pb-32 sm:pb-36 lg:pb-40">
        <PageCanvas sheet="none" className="pt-10 sm:pt-16 lg:pt-20">
          <div className="@container">
            <div className="vx-hero-words">
              <h1
                lang="bn"
                className="font-bengali text-display leading-tight font-bold text-balance text-ink-900"
              >
                {t.landing.headlineBn}
              </h1>
              <p className="mt-4 text-section font-semibold text-balance text-ink-700">{t.landing.headline}</p>
            </div>
            <form
              action={`/${locale}/routes`}
              method="get"
              className="grid max-w-3xl grid-cols-[6fr_5fr] gap-x-3 gap-y-4 rounded-panel bg-surface p-4 shadow-raised sm:p-5 lg:mt-10 @xl:grid-cols-[1fr_1fr_auto] @xl:items-end"
            >
              {/* The headline promises routes from Bangladesh, so the search keeps to them. */}
              <input type="hidden" name="from" value="BD" />
              <FormField label={t.landing.country}>
                <select name="to" defaultValue="" className={inputClass()}>
                  <option value="">{t.landing.anyCountry}</option>
                  {destinations.map((destination) => (
                    <option key={destination.code} value={destination.code}>
                      {destination.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={t.search.studyLevel}>
                <select name="level" defaultValue="" className={inputClass()}>
                  <option value="">{t.landing.anyLevel}</option>
                  {STUDY_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {t.studyLevel[level]}
                    </option>
                  ))}
                </select>
              </FormField>
              <button
                type="submit"
                className={buttonClass('primary', {
                  className: 'vx-press @max-xl:col-span-2',
                })}
              >
                {t.landing.findMyRoute}
              </button>
            </form>
          </div>
        </PageCanvas>
      </section>

      <PageCanvas sheet="none" className="relative -mt-24 pb-10">
        {results.routes.length === 0 ? null : (
          <TimeChart routes={results.routes} total={results.total} dictionary={t} locale={locale} />
        )}
        <HowItWorksStrip dictionary={t} locale={locale} />
      </PageCanvas>
    </>
  )
}

const DAYS_PER_MONTH = 30.4
const COLUMNS = '@3xl:grid-cols-[minmax(12rem,18rem)_8.5rem_1fr_1.25rem]'

/** Every route drawn to one scale, in alphabetical order of country, so length can be compared. */
function TimeChart({
  routes,
  total,
  dictionary: t,
  locale,
}: {
  routes: readonly RouteSummary[]
  total: number
  dictionary: Dictionary
  locale: string
}) {
  const kind = (route: RouteSummary) =>
    [levelName(route, t)]
      .concat(mechanismName(route, t)?.toLowerCase() ?? [])
      .join(', ')
  const rows = routes
    .map((route) => ({
      route,
      country: countryName(route.destinationCountry),
      days: estimatedDurationDays(route.graph),
      /** The intake is added only where it is needed to tell two routes apart. */
      detail: routes.some(
        (other) =>
          other.id !== route.id &&
          other.destinationCountry === route.destinationCountry &&
          kind(other) === kind(route),
      )
        ? [kind(route), route.intake].filter(Boolean).join(', ')
        : kind(route),
    }))
    .sort(
      (a, b) => a.country.localeCompare(b.country) || a.route.title.localeCompare(b.route.title),
    )
  const scaleDays = Math.max(1, ...rows.map((row) => row.days ?? 0))
  const months = scaleDays / DAYS_PER_MONTH
  const every = [1, 3, 6, 12, 24].find((size) => months / size <= 5) ?? 36
  const ticks = Array.from({ length: Math.floor(months / every) + 1 }, (_, i) => ({
    month: i * every,
    left: `${((i * every) / months) * 100}%`,
  }))
  const lines = ticks.map((tick) => (
    <span
      key={tick.month}
      aria-hidden="true"
      className="absolute inset-y-0 w-px bg-hairline"
      style={{ left: tick.left }}
    />
  ))

  return (
    <section
      aria-labelledby="time-chart"
      className="@container rounded-panel border border-hairline bg-surface shadow-raised"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 px-4 pt-5 sm:px-6">
        <h2 id="time-chart" className="text-section font-semibold text-ink-900">
          {t.landing.chartTitle}
        </h2>
        <p className="text-meta text-ink-500">{t.landing.chartUnit}</p>
      </div>

      <div aria-hidden="true" className={`grid gap-x-4 px-4 pt-3 sm:px-6 ${COLUMNS}`}>
        <div className="relative h-7 @3xl:col-start-3">
          {ticks.map((tick) => (
            <span
              key={tick.month}
              className={`absolute top-0 text-micro whitespace-nowrap text-ink-500 tabular-nums ${tick.month === 0 ? '' : '-translate-x-1/2'}`}
              style={{ left: tick.left }}
            >
              {tick.month === 0 ? t.landing.tickStart : tick.month}
            </span>
          ))}
        </div>
      </div>

      <ul className="divide-y divide-hairline border-t border-hairline">
        {rows.map(({ route, country, days, detail }, index) => (
          <li key={route.id}>
            <Link
              href={`/${locale}/routes/${route.slug}`}
              className={`group relative grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 transition-colors duration-150 hover:bg-brand-50 focus-visible:bg-brand-50 active:bg-surface-muted sm:px-6 ${COLUMNS}`}
            >
              <span className="flex min-w-0 items-center gap-3 py-2.5">
                <CountryFlag code={route.destinationCountry} />
                <span className="min-w-0">
                  <span className="block text-body font-semibold text-ink-900 group-hover:text-brand-700">
                    {country}
                  </span>
                  <span className="block text-meta text-ink-500">{detail}</span>
                </span>
              </span>
              <span className="text-body text-ink-700 tabular-nums">
                {days === null ? t.landing.lengthUnknown : t.route.durationShort(days)}
              </span>
              <span
                aria-hidden="true"
                className="relative flex min-h-11 items-center self-stretch @max-3xl:col-span-2 @max-3xl:pb-3"
              >
                {lines}
                {days === null ? null : (
                  <span
                    className="vx-draw-across relative block w-full"
                    style={{ '--i': index } as React.CSSProperties}
                  >
                    <Ribbon
                      graph={route.graph}
                      strings={rendererStrings(t)}
                      scaleDays={scaleDays}
                    />
                  </span>
                )}
              </span>
              <svg
                viewBox="0 0 16 16"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
                className="text-ink-500 transition-transform duration-300 ease-(--ease-spring) group-hover:translate-x-1 group-hover:text-brand-700 @max-3xl:hidden"
              >
                <path d="m6 3.5 4.5 4.5L6 12.5" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>

      {total > rows.length ? (
        <p className="border-t border-hairline px-4 py-2 sm:px-6">
          <Link
            href={`/${locale}/routes`}
            className="inline-flex min-h-11 items-center text-body font-medium text-brand-700 underline decoration-control underline-offset-4 hover:decoration-current"
          >
            {t.landing.allRoutes(total)}
          </Link>
        </p>
      ) : null}
    </section>
  )
}
