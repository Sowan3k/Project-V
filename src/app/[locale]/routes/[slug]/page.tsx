import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { BuildGuide, BuildStageGuide, type GuideStage } from '@/components/build-guide'
import { AddStepForm, ContributionInvitation } from '@/components/contribute'
import { DISCLOSURE } from '@/components/form-parts'
import { FlagDuplicateForm } from '@/components/lifecycle'
import { NeedsHelp } from '@/components/needs-help'
import { RouteBar, RouteNotices } from '@/components/route-context'
import { RouteField } from '@/components/route-map'
import { StageConnections, StageSteps } from '@/components/stage-panel'
import { STAGE_SORTS, StageTable, type StageSort } from '@/components/stage-table'
import { RouteAbout, StartHere } from '@/components/start-here'
import { StepFields } from '@/components/step-fields'
import {
  ConnectionList,
  ConnectStepsForm,
  IncompleteRoadNotice,
  ReviseRouteForm,
  ReviseStepForm,
  StepArchiveControl,
} from '@/components/structure'
import { RoutePassportPanel } from '@/components/trust'
import { Disclosure } from '@/components/ui'
import { PanelHead, Workspace } from '@/components/workspace'
import { isLocale } from '@/i18n/config'
import { FIRST_FACTS } from '@/domain/starter-stages'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { stageKindName } from '@/i18n/own-names'
import { getDictionary } from '@/i18n/get-dictionary'
import { labelLines, layout, ROAD } from '@/renderer'
import { currentViewer } from '@/server/auth'
import { getRouteFacts, type OfficialFact } from '@/server/routes/facts'
import type { RouteDetail } from '@/server/routes/read'
import {
  getRouteBySlug,
  getRouteStructure,
  getStepFields,
  routeAttention,
  searchRoutes,
} from '@/server/routes/read'

import { flagDuplicateAction } from './actions'

/**
 * A route on one screen: a bar, the road, and a panel (FR-03, FR-06, FR-09, VR-03 to VR-05).
 *
 * What is open lives in the address. `?step=` opens a stage in the panel, `?view=table` shows
 * the same stages as rows, `?sort=` orders those rows. Every state can be shared and works
 * without JavaScript. Reading is anonymous; the session only adds the editing controls.
 */
export const dynamic = 'force-dynamic'

/** The route's own name, so three open tabs can be told apart. */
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
  return { title: route.title, description: route.summary ?? t.meta.description }
}

/** What a card on the map has room for once a reader zooms in: two lines, broken at words. */
const FACT = { lines: 2, length: 29 } as const

/** The first fact over as many lines as it needs, and the next one if a line is left. */
function shortFacts(facts: readonly OfficialFact[], t: Dictionary): readonly string[] {
  const labels: Partial<Record<OfficialFact['category'], string>> = t.route.factLabel
  const shown: string[] = []
  for (const fact of facts) {
    const left = FACT.lines - shown.length
    if (left === 0) break
    const text = `${labels[fact.category] ?? t.fieldCategory[fact.category]}: ${fact.value}`
    const lines = labelLines(text, FACT.length).map((line) => line.slice(0, FACT.length))
    shown.push(...lines.slice(0, left))
    if (lines.length > left) shown.push(`${shown.pop()?.replace(/[\s,;:.(–-]+$/, '') ?? ''}…`)
  }
  return shown
}

export default async function RoutePage({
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

  const query = await searchParams
  const one = (name: string) => {
    const value = query[name]
    return Array.isArray(value) ? value[0] : value
  }
  const view = one('view') === 'table' ? 'table' : 'map'
  const sort: StageSort = STAGE_SORTS.find((name) => name === one('sort')) ?? 'order'
  const openStep = route.steps.find((step) => step.id === one('step')) ?? null
  // Only somebody who came from "Add a route", or asked for the guide, has this in the address.
  const guided = one('build') === '1'
  const adding = guided ? (FIRST_FACTS.find((kind) => kind === one('add')) ?? null) : null

  const [viewer, attention, facts, fields] = await Promise.all([
    currentViewer(),
    routeAttention(route.id),
    getRouteFacts(route.id),
    openStep === null ? [] : getStepFields(openStep.id),
  ])

  // Changing one part of the address keeps the others, so opening a stage keeps the table.
  const href = (change: {
    step?: string | null
    view?: string
    sort?: StageSort
    build?: boolean
  }) => {
    const next = { step: openStep?.id ?? null, view, sort, build: guided, ...change }
    const search = new URLSearchParams()
    if (next.build) search.set('build', '1')
    if (next.view === 'table') search.set('view', 'table')
    if (next.view === 'table' && next.sort !== 'order') search.set('sort', next.sort)
    if (next.step !== null) search.set('step', next.step)
    const text = search.toString()
    return `/${locale}/routes/${route.slug}${text === '' ? '' : `?${text}`}`
  }

  // The road's order and numbers, for everything on the page that names a stage.
  const ordered = [...layout(route.graph, ROAD).nodes].sort((a, b) => a.ordinal - b.ordinal)
  const stepHrefs = Object.fromEntries(
    ordered.map((node) => [node.step.id, href({ step: node.step.id })]),
  )
  const openIndex = ordered.findIndex((node) => node.step.id === openStep?.id)
  const openNode = ordered[openIndex]

  const building = guided && viewer !== null
  const guideStages: readonly GuideStage[] = ordered.map((node) => {
    const step = route.steps.find((each) => each.id === node.step.id)
    return {
      id: node.step.id,
      label: node.step.label,
      ordinal: node.ordinal,
      facts: step?.fieldCount ?? 0,
      timed: (step?.typicalDurationDays ?? null) !== null,
      href: `${stepHrefs[node.step.id]!}#route-step-info`,
    }
  })
  const guideStage = guideStages[openIndex]
  const structure =
    building && guideStage?.timed === false ? await getRouteStructure(route.id) : null
  const untimed = structure?.steps.find((step) => step.id === openStep?.id)

  const panel =
    openStep === null || openNode === undefined ? (
      <>
        <PanelHead title={t.route.factsLabel} />
        <RouteSummary
          route={route}
          locale={locale}
          signedIn={viewer !== null}
          dictionary={t}
          guide={
            building ? (
              <BuildGuide
                stages={guideStages}
                closeHref={href({ build: false })}
                dictionary={t}
              />
            ) : null
          }
          guideHref={href({ build: true })}
          trust={
            <>
              <RoutePassportPanel
                trust={route.trust}
                sources={facts.byGroup}
                needsHelpHref="#needs-help"
                dictionary={t}
              />
              <NeedsHelp
                attention={attention}
                locale={locale}
                slug={route.slug}
                stepOrder={new Map(ordered.map((node) => [node.step.id, node.ordinal]))}
                dictionary={t}
              />
            </>
          }
          start={
            ordered[0] === undefined ? null : (
              <StartHere
                label={ordered[0].step.label}
                duration={
                  ordered[0].step.typicalDurationDays === null
                    ? null
                    : t.route.durationShort(ordered[0].step.typicalDurationDays, ordered[0].step.longestDurationDays)
                }
                href={stepHrefs[ordered[0].step.id]!}
                dictionary={t}
              />
            )
          }
        />
      </>
    ) : (
      <>
        <PanelHead
          title={`${openNode.ordinal}. ${openStep.label}`}
          meta={[
            stageKindName(openNode.step, t),
            openStep.typicalDurationDays === null
              ? t.route.timingUnknown
              : t.route.durationShort(openStep.typicalDurationDays, openStep.longestDurationDays),
            openStep.earliestStartOffsetDays === null
              ? null
              : t.route.startsAfterShort(openStep.earliestStartOffsetDays),
          ]
            .filter((part) => part !== null)
            .join(' · ')}
          closeHref={`${href({ step: null })}#stage-${openStep.id}`}
          closeLabel={t.field.close}
        />
        <div id="route-step-info" className="scroll-mt-48 space-y-5 px-5 pt-2 pb-8">
          {building && guideStage !== undefined ? (
            <BuildStageGuide
              stage={guideStage}
              stages={guideStages}
              adding={adding}
              addHref={(kind) => `${href({})}&add=${kind}#add-information`}
              overviewHref={href({ step: null, build: false })}
              dictionary={t}
            />
          ) : null}
          <div className="space-y-2">
            <StageSteps ordered={ordered} index={openIndex} hrefs={stepHrefs} dictionary={t} />
            <StageConnections
              graph={route.graph}
              stepId={openStep.id}
              ordered={ordered}
              hrefs={stepHrefs}
              dictionary={t}
            />
          </div>
          <StepFields
            step={openStep}
            fields={fields}
            route={route}
            locale={locale}
            signedIn={viewer !== null}
            startOpen={building && (openStep.fieldCount === 0 || adding !== null)}
            startKind={building ? adding : null}
            dictionary={t}
          />
          {untimed === undefined ? null : (
            <ReviseStepForm step={untimed} routeSlug={route.slug} locale={locale} dictionary={t} />
          )}
          <StageSteps ordered={ordered} index={openIndex} hrefs={stepHrefs} dictionary={t} />
          {/* Said here too: a stage without warnings must not read as approved (invariant 12). */}
          <p className="text-meta text-ink-500">{t.trust.passport.noVerificationClaim}</p>
        </div>
      </>
    )

  return (
    <Workspace
      bar={
        <RouteBar
          route={route}
          dictionary={t}
          locale={locale}
          tab="overview"
          actions={
            <ViewSwitch
              view={view}
              mapHref={href({ view: 'map' })}
              tableHref={href({ view: 'table' })}
              dictionary={t}
            />
          }
        />
      }
      panel={panel}
      panelLabel={openStep === null ? t.route.factsLabel : openStep.label}
      open={openNode !== undefined}
      sheet={view === 'table' && ordered.length > 0}
    >
      {view === 'table' && ordered.length > 0 ? (
        <StageTable
          nodes={ordered}
          sort={sort}
          sortHrefs={{
            order: href({ sort: 'order' }),
            time: href({ sort: 'time' }),
            start: href({ sort: 'start' }),
            category: href({ sort: 'category' }),
          }}
          stepHrefs={stepHrefs}
          selectedStepId={openStep?.id}
          officialByStep={facts.officialByStep}
          dictionary={t}
        />
      ) : (
        <RouteField
          graph={route.graph}
          dictionary={t}
          selectedStepId={openStep?.id}
          stepHrefs={stepHrefs}
          details={
            new Map(
              [...facts.officialFacts].map(([id, list]) => [
                id,
                shortFacts(list, t),
              ]),
            )
          }
        />
      )}
    </Workspace>
  )
}

/** The same stages as a map or as a table. Two addresses, so both can be shared. */
function ViewSwitch({
  view,
  mapHref,
  tableHref,
  dictionary: t,
}: {
  view: 'map' | 'table'
  mapHref: string
  tableHref: string
  dictionary: Dictionary
}) {
  const options = [
    { id: 'map', label: t.route.viewMap, href: mapHref },
    { id: 'table', label: t.route.viewTable, href: tableHref },
  ]
  return (
    <nav aria-label={t.route.viewLabel} className="vx-slot flex rounded-panel border border-hairline bg-surface-muted p-0.5 text-meta">
      {options.map((option) => (
        <Link
          key={option.id}
          href={option.href}
          aria-current={option.id === view ? 'true' : undefined}
          className={`vx-press inline-flex min-h-10 items-center rounded-control px-3 transition-colors lg:min-h-8 ${
            option.id === view
              ? 'bg-surface font-medium text-ink-900 shadow-panel'
              : 'text-ink-700 hover:text-ink-900'
          }`}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  )
}

/** The panel while no stage is open. */
function RouteSummary({
  route,
  locale,
  signedIn,
  trust,
  start,
  guide,
  guideHref,
  dictionary: t,
}: {
  route: RouteDetail
  locale: string
  signedIn: boolean
  trust: React.ReactNode
  start: React.ReactNode
  /** Present only while somebody is building this route. */
  guide: React.ReactNode
  guideHref: string
  dictionary: Dictionary
}) {
  return (
    <div className="space-y-6 px-5 pt-4 pb-6">
      {guide}
      <div>
        <RouteAbout route={route} dictionary={t} />
        <RouteNotices route={route} dictionary={t} locale={locale} />
      </div>
      {start}
      <div className="space-y-2">{trust}</div>
      <div className="border-t border-hairline">
        {signedIn ? (
          // Open on a route without stages, where adding the first one is the only thing to do.
          <Disclosure
            summary={t.route.editTitle}
            open={route.stepCount === 0 || guide !== null}
            className={DISCLOSURE}
          >
            <div className="pb-4">
              {guide === null && route.stepCount > 0 ? (
                <Link
                  href={guideHref}
                  className="inline-flex min-h-11 items-center text-meta font-medium text-brand-700 underline decoration-hairline underline-offset-2 lg:min-h-9"
                >
                  {t.build.guideOpen}
                </Link>
              ) : null}
              <AddStepForm route={route} locale={locale} dictionary={t} />
              <MaintainRoad route={route} locale={locale} dictionary={t} />
              <DuplicateFlag route={route} locale={locale} dictionary={t} />
            </div>
          </Disclosure>
        ) : (
          <ContributionInvitation
            dictionary={t}
            locale={locale}
            next={`/${locale}/routes/${route.slug}`}
          />
        )}
      </div>
    </div>
  )
}

/**
 * Flag this route as the same journey as another. Only routes with the same countries and
 * study level can be (§40.1), so the list is one page of those.
 */
async function DuplicateFlag({
  route,
  locale,
  dictionary: t,
}: {
  route: RouteDetail
  locale: string
  dictionary: Dictionary
}) {
  const { routes } = await searchRoutes({
    originCountry: route.originCountry,
    destinationCountry: route.destinationCountry,
    studyLevel: route.studyLevel,
  })
  return (
    <FlagDuplicateForm
      route={route}
      candidates={routes.filter((candidate) => candidate.id !== route.id)}
      locale={locale}
      signedIn
      action={flagDuplicateAction}
      dictionary={t}
    />
  )
}

/**
 * Everything a contributor can do to the shape of this route (FR-14, FR-21). Its own component
 * so an anonymous reader never pays for the second read of the structure.
 */
async function MaintainRoad({
  route,
  locale,
  dictionary: t,
}: {
  route: RouteDetail
  locale: string
  dictionary: Dictionary
}) {
  const structure = await getRouteStructure(route.id)

  return (
    <div className="mt-2">
      <IncompleteRoadNotice structure={structure} dictionary={t} />
      <ReviseRouteForm route={route} structure={structure} locale={locale} dictionary={t} />
      <ConnectStepsForm
        structure={structure}
        routeSlug={route.slug}
        locale={locale}
        dictionary={t}
      />
      <ConnectionList
        structure={structure}
        routeSlug={route.slug}
        locale={locale}
        dictionary={t}
      />
      <Disclosure summary={t.structure.reviseStep} className={DISCLOSURE}>
        <ul
          id="edit-stages"
          className="mt-2 scroll-mt-32 divide-y divide-hairline border-y border-hairline"
        >
          {structure.steps.map((step) => (
            <li key={step.id} className="py-2">
              <p className="text-body font-medium text-ink-900">
                {step.label}
                {step.archived ? (
                  <span className="ml-2 text-meta font-normal text-ink-500">
                    {t.structure.archivedNote}
                  </span>
                ) : null}
              </p>
              <div className="flex flex-wrap items-start gap-x-4">
                {step.archived ? null : (
                  <ReviseStepForm
                    step={step}
                    routeSlug={route.slug}
                    locale={locale}
                    dictionary={t}
                  />
                )}
                <StepArchiveControl
                  step={step}
                  routeSlug={route.slug}
                  locale={locale}
                  dictionary={t}
                />
              </div>
            </li>
          ))}
        </ul>
      </Disclosure>
      <p className="mt-3 text-meta text-ink-500">{t.structure.maintainLede}</p>
    </div>
  )
}
