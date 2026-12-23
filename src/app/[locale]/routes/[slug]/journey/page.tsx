import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JourneyPanel } from '@/components/journey/journey-panel'
import { StagePanel } from '@/components/journey/stage-panel'
import { journeyStages } from '@/components/journey/stages'
import { RouteBar } from '@/components/route-context'
import { RouteField } from '@/components/route-map'
import { rendererStrings } from '@/components/route-shared'
import { LinkButton, buttonClass } from '@/components/ui'
import { PanelHead, Workspace } from '@/components/workspace'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { Ribbon } from '@/renderer'
import { currentViewer } from '@/server/auth'
import { getJourneyForRoute } from '@/server/journeys/read'
import { getRouteBySlug } from '@/server/routes/read'

import { followRouteAction } from './actions'

/**
 * My journey: the public route with one person's private progress on it (FR-23 to FR-27, FR-41).
 *
 * Everything private comes from `getJourneyForRoute(viewer.id, ...)`, which cannot be called
 * without a user id. Nothing here accepts a file or claims a completion was checked. Every
 * control is a plain form, and the open stage is `?step=<id>`, so it all works without a script.
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  const route = await getRouteBySlug(slug)
  if (route === null) return { title: t.notPublished.title }
  return {
    title: t.meta.routeJourney(route.title), description: route.summary ?? t.meta.description,
    // robots.txt only stops the page being fetched. This keeps the private URL out of an index.
    robots: { index: false, follow: false },
  }
}

export default async function JourneyPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const route = await getRouteBySlug(slug)
  if (!route) notFound()

  const viewer = await currentViewer()
  const record = viewer
    ? await getJourneyForRoute(viewer.id, route.id, { includeArchived: true })
    : null
  const journey = record?.archivedAt === null ? record : null

  const stages = journeyStages(route.graph, journey?.progress ?? [])
  const { step } = await searchParams
  const open = journey === null ? undefined : stages.find((stage) => stage.id === step)

  // Without a journey there is nothing to record, so a stage leads to its public page.
  const stagePage = `/${locale}/routes/${slug}${journey === null ? '' : '/journey'}`
  const stepHrefs = Object.fromEntries(
    stages.map(({ id }) => [id, `${stagePage}?step=${encodeURIComponent(id)}`]),
  )

  const annotations =
    journey === null
      ? undefined
      : {
          progressByStep: Object.fromEntries(
            journey.progress.map((row) => [row.stepId, row.status]),
          ),
        }

  const panel =
    viewer === null ? (
      <Invitation title={t.journey.title} text={t.journey.signInToFollow}>
        <LinkButton
          href={`/${locale}/signin?next=${encodeURIComponent(`/${locale}/routes/${slug}/journey`)}`}
        >
          {t.auth.signIn}
        </LinkButton>
      </Invitation>
    ) : journey === null ? (
      <Invitation
        title={t.journey.title}
        text={record === null ? t.journey.privateExplainer : t.journey.resumed}
      >
        <form action={followRouteAction}>
          <input type="hidden" name="routeId" value={route.id} />
          <input type="hidden" name="slug" value={slug} />
          <button type="submit" className={buttonClass('primary', { className: 'vx-press' })}>
            {record === null ? t.journey.follow : t.journey.resume}
          </button>
        </form>
      </Invitation>
    ) : open === undefined ? (
      <JourneyPanel
        journey={journey}
        stages={stages}
        band={<Ribbon graph={route.graph} strings={rendererStrings(t)} annotations={annotations} />}
        userId={viewer.id}
        locale={locale}
        slug={slug}
        dictionary={t}
      />
    ) : (
      <StagePanel
        stage={open}
        stages={stages}
        journey={journey}
        locale={locale}
        slug={slug}
        dictionary={t}
      />
    )

  return (
    <Workspace
      bar={<RouteBar route={route} dictionary={t} locale={locale} tab="journey" />}
      panel={panel}
      panelLabel={t.journey.title}
      open={open !== undefined}
    >
      {/* The panel lists the same stages, and on a phone it would sit under the whole road. */}
      <div className="flex min-h-0 flex-1 flex-col max-md:hidden">
        <RouteField
          graph={route.graph}
          dictionary={t}
          selectedStepId={open?.id}
          stepHrefs={stepHrefs}
          annotations={annotations}
        />
      </div>
    </Workspace>
  )
}

function Invitation({
  title,
  text,
  children,
}: {
  title: string
  text: string
  children: React.ReactNode
}) {
  return (
    <>
      <PanelHead title={title} />
      <div className="grid max-w-prose justify-items-start gap-5 px-5 py-6">
        <p className="text-body text-ink-700">{text}</p>
        {children}
      </div>
    </>
  )
}
