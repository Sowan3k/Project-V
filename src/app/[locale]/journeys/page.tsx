import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { CSSProperties, ReactNode } from 'react'

import { journeyStages, nextStage, stagesDone } from '@/components/journey/stages'
import { CountryFlag } from '@/components/country-flag'
import { PageCanvas } from '@/components/layout'
import { rendererStrings } from '@/components/route-shared'
import { LinkButton } from '@/components/ui'
import { isLocale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { getDictionary } from '@/i18n/get-dictionary'
import { countryName } from '@/lib/country-name'
import { Ribbon } from '@/renderer'
import { currentViewer } from '@/server/auth'
import { listJourneys, type JourneyView } from '@/server/journeys/read'
import { getRouteBySlug, type RouteDetail } from '@/server/routes/read'

/**
 * Every route this person follows, one object each (FR-23). All of it comes from
 * `listJourneys(viewer.id)`, which has no form that works without a user id.
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  return {
    title: t.meta.journeysTitle,
    // robots.txt only stops the page being fetched. This keeps the private URL out of an index.
    robots: { index: false, follow: false },
  }
}

export default async function JourneysPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const viewer = await currentViewer()
  if (!viewer) {
    return (
      <Frame title={t.journey.indexTitle} text={t.journey.privateExplainer}>
        <LinkButton href={`/${locale}/signin?next=${encodeURIComponent(`/${locale}/journeys`)}`}>
          {t.auth.signIn}
        </LinkButton>
      </Frame>
    )
  }

  const journeys = await listJourneys(viewer.id)
  if (journeys.length === 0) {
    return (
      <Frame title={t.journey.indexTitle} text={t.journey.indexEmpty}>
        <LinkButton href={`/${locale}/routes`}>{t.journey.findRoute}</LinkButton>
      </Frame>
    )
  }

  // The route itself supplies the stages, so the count here is the one the journey page shows.
  const rows = await Promise.all(
    journeys.map(async (journey) => ({
      journey,
      route: await getRouteBySlug(journey.routeSlug),
    })),
  )

  return (
    <Frame title={t.journey.indexTitle} text={t.journey.privateBadge}>
      <ul className="grid w-full gap-5">
        {rows.map(({ journey, route }, index) => (
          <li key={journey.id}>
            <JourneyRow
              journey={journey}
              route={route}
              index={index}
              locale={locale}
              dictionary={t}
            />
          </li>
        ))}
      </ul>
    </Frame>
  )
}

function Frame({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <PageCanvas className="py-10">
      <div className="grid max-w-5xl justify-items-start">
        <h1 className="text-title font-semibold tracking-tight text-ink-900">{title}</h1>
        <p className="mt-2 mb-8 max-w-prose text-body text-ink-700">{text}</p>
        {children}
      </div>
    </PageCanvas>
  )
}

function JourneyRow({
  journey,
  route,
  index,
  locale,
  dictionary: t,
}: {
  journey: JourneyView
  /** Null once a route has left public view. The journey is still this person's. */
  route: RouteDetail | null
  index: number
  locale: string
  dictionary: Dictionary
}) {
  const stages = route === null ? [] : journeyStages(route.graph, journey.progress)
  const next = nextStage(stages)

  return (
    <Link
      href={`/${locale}/routes/${journey.routeSlug}/journey`}
      className="vx-lift @container block rounded-panel border border-hairline bg-surface p-5 shadow-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 className="flex items-center gap-3 text-section font-semibold text-ink-900">
          {route === null ? null : <CountryFlag code={route.destinationCountry} />}
          {route === null ? journey.routeTitle : countryName(route.destinationCountry)}
        </h2>
        {route === null ? null : (
          <p className="text-body text-ink-900 tabular-nums">
            {t.journey.overall(stagesDone(stages), stages.length)}
          </p>
        )}
      </div>
      {route === null ? null : (
        <>
          <p className="mt-0.5 text-meta text-ink-500">{journey.routeTitle}</p>
          <div className="vx-draw-across mt-4" style={{ '--i': index } as CSSProperties}>
            <Ribbon
              graph={route.graph}
              strings={rendererStrings(t)}
              annotations={{
                progressByStep: Object.fromEntries(
                  journey.progress.map((row) => [row.stepId, row.status]),
                ),
              }}
            />
          </div>
          <p className="mt-4 text-body text-ink-900">
            {next === null ? (
              t.journey.nothingLeft
            ) : (
              <>
                <span className="text-ink-500">{t.journey.next}: </span>
                {next.label}
              </>
            )}
          </p>
        </>
      )}
    </Link>
  )
}
