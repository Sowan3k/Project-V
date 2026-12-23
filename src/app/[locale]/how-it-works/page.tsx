import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CategoryLegend } from '@/components/category-legend'
import { FieldViewport } from '@/components/field-viewport'
import { PageCanvas } from '@/components/layout'
import { rendererStrings } from '@/components/route-shared'
import { Disclosure, GuidanceList, NumberedFlow } from '@/components/ui'
import { estimatedDurationDays } from '@/domain/fly-window'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { countryName } from '@/lib/country-name'
import { layout, ResponsiveRoad, Ribbon, RIBBON } from '@/renderer'
import { searchRoutes } from '@/server/routes/read'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  return { title: t.howItWorks.title, description: t.howItWorks.lede }
}

/**
 * How it works: a published route drawn as a band and as a road, then what the two kinds of
 * source mean. With no timed route in the database the drawings are left out.
 */
export default async function HowItWorksPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const { routes } = await searchRoutes()
  const example = routes
    .map((route) => ({
      route,
      country: countryName(route.destinationCountry),
      days: estimatedDurationDays(route.graph),
    }))
    .sort((a, b) => a.country.localeCompare(b.country) || a.route.slug.localeCompare(b.route.slug))
    .find((entry) => entry.days !== null)

  const heading = 'text-section font-semibold text-ink-900'
  const section = 'mt-12 border-t border-hairline pt-6'

  return (
    <PageCanvas className="py-8 sm:py-10">
      <h1 className="text-title font-semibold text-ink-900">{t.howItWorks.title}</h1>
      <p className="mt-3 max-w-prose text-panel text-ink-700">{t.howItWorks.lede}</p>

      {example === undefined || example.days === null ? null : (
        <>
          <section aria-labelledby="band" className="mt-8">
            <h2 id="band" className={heading}>
              {t.howItWorks.bandTitle}
            </h2>
            <p className="mt-1 text-body text-ink-700">
              {t.howItWorks.bandLede(example.country, t.route.durationShort(example.days))}
            </p>
            <div className="mt-4 rounded-panel border border-hairline bg-surface p-4 shadow-panel sm:p-6">
              <div className="vx-draw-across">
                <Ribbon graph={example.route.graph} strings={rendererStrings(t)} />
              </div>
              <LongestStep graph={example.route.graph} label={t.howItWorks.longest} duration={t.route.durationShort} />
              <h3 className="sr-only">{t.howItWorks.keyTitle}</h3>
              <div className="mt-5 border-t border-hairline pt-4">
                <CategoryLegend dictionary={t} />
              </div>
            </div>
          </section>

          <section aria-labelledby="road" className="vx-reveal mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h2 id="road" className={heading}>
                {t.howItWorks.roadTitle}
              </h2>
              <Link
                href={`/${locale}/routes/${example.route.slug}`}
                className="inline-flex min-h-11 items-center text-body font-medium text-brand-700 underline decoration-control underline-offset-4 hover:decoration-current"
              >
                {t.howItWorks.openRoute}
              </Link>
            </div>
            <p className="text-body text-ink-700">{t.howItWorks.roadLede}</p>
            <div className="mt-4 overflow-hidden rounded-panel border border-hairline bg-surface shadow-panel">
              <FieldViewport label={t.field.label} className="max-h-[70dvh]">
                <ResponsiveRoad graph={example.route.graph} strings={rendererStrings(t)} />
              </FieldViewport>
            </div>
          </section>
        </>
      )}

      <section aria-labelledby="sources" className={section}>
        <h2 id="sources" className={heading}>
          {t.howItWorks.sourcesTitle}
        </h2>
        <dl className="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">
          <div>
            <dt className="text-panel font-semibold text-ink-900">{t.howItWorks.officialTitle}</dt>
            <dd className="mt-1 max-w-prose text-body text-ink-700">{t.howItWorks.officialBody}</dd>
          </div>
          <div>
            <dt className="text-panel font-semibold text-ink-900">{t.howItWorks.communityTitle}</dt>
            <dd className="mt-1 max-w-prose text-body text-ink-700">{t.howItWorks.communityBody}</dd>
          </div>
        </dl>
        <p className="mt-6 max-w-prose text-body font-medium text-ink-900">{t.howItWorks.limits}</p>
      </section>

      <section aria-labelledby="corrections" className={section}>
        <h2 id="corrections" className={heading}>
          {t.howItWorks.contributingTitle}
        </h2>
        <dl className="mt-4 grid gap-x-12 gap-y-4 md:grid-cols-2">
          {t.howItWorks.actions.map((action) => (
            <div key={action.label}>
              <dt className="text-body font-semibold text-ink-900">{action.label}</dt>
              <dd className="max-w-prose text-body text-ink-700">{action.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="safety" aria-labelledby="safety-title" className={section}>
        <h2 id="safety-title" className={heading}>
          {t.howItWorks.safetyTitle}
        </h2>
        <p className="mt-1 max-w-prose text-body text-ink-700">{t.howItWorks.safetyLede}</p>
        <Disclosure summary={t.howItWorks.safetyMore} className="mt-3 max-w-prose">
          <NumberedFlow className="mt-4" stages={t.safety.whatHappens} />
          <h3 className="mt-6 text-panel font-semibold text-ink-900">{t.safety.quarantineHowTitle}</h3>
          <GuidanceList className="mt-2" lines={t.safety.quarantineHow} />
          <p className="mt-4 text-meta text-ink-700">{t.safety.reportPrivate}</p>
        </Disclosure>
      </section>
    </PageCanvas>
  )
}

/** A leader line from the longest block of the band to its name and length. */
function LongestStep({
  graph,
  label,
  duration,
}: {
  graph: Parameters<typeof layout>[0]
  label: (step: string, length: string) => string
  duration: (days: number, longest?: number | null) => string
}) {
  const frame = layout(graph, RIBBON)
  const longest = frame.nodes
    .filter((node) => node.step.typicalDurationDays !== null)
    .sort((a, b) => (b.step.typicalDurationDays ?? 0) - (a.step.typicalDurationDays ?? 0))
    .at(0)
  if (longest === undefined || longest.step.typicalDurationDays === null) return null
  const at = (longest.x / frame.width) * 100
  const right = at > 50
  return (
    <p className="relative pt-5 text-meta text-ink-700">
      <span
        aria-hidden="true"
        className="absolute top-1 h-4 w-px bg-ink-500"
        style={{ left: `${at}%` }}
      />
      <span
        className={`block ${right ? 'text-right' : ''}`}
        style={right ? { paddingRight: `${100 - at}%` } : { paddingLeft: `${at}%` }}
      >
        {label(longest.step.label, duration(longest.step.typicalDurationDays, longest.step.longestDurationDays))}
      </span>
    </p>
  )
}
