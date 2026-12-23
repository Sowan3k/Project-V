import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ChangeItem, DisruptionItem, ItemList, RelevanceNote } from '@/components/changes'
import { DISCLOSURE, submitClass } from '@/components/form-parts'
import { Disclosure, EmptyState, LinkButton, TabNav } from '@/components/ui'
import type { ChangeRelevance, DisruptionRelevance } from '@/domain/changes'
import type { ChangeSeverity } from '@/domain/enums'
import { CHANGE_SEVERITIES } from '@/domain/enums'
import { isLocale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { getDictionary } from '@/i18n/get-dictionary'
import { currentViewer } from '@/server/auth'
import {
  currentDisruptions,
  recentChanges,
  type ChangeView,
  type DisruptionView,
  type FeedRoute,
} from '@/server/changes/read'
import { followedRouteReports, type FollowedRouteReport } from '@/server/journeys/changes'

/**
 * Updates: every change and disruption, in four tabs that are each a URL (FR-28, FR-29, FR-62).
 *
 * Rows are ordered by when they were recorded. Whether one reaches the reader is decided on its
 * effective date by `changeRelevance`, as on the route's own Changes tab (invariant 21, BR-26).
 */

export const UPDATE_TABS = ['all', 'journey', 'following', 'elsewhere'] as const
export type UpdateTab = (typeof UPDATE_TABS)[number]

const TAB_PATH: Record<UpdateTab, string> = {
  all: '',
  journey: '/journey',
  following: '/following',
  elsewhere: '/elsewhere',
}

const SHOW_VALUES = ['both', 'changes', 'disruptions'] as const
type Show = (typeof SHOW_VALUES)[number]

type SearchParams = Record<string, string | string[] | undefined>

const FEED_LIMIT = 50

/** What the query string asked for, with anything unrecognised ignored rather than trusted. */
function readFilters(query: SearchParams): {
  show: Show
  severities: ChangeSeverity[]
} {
  const rawShow = Array.isArray(query.show) ? query.show[0] : query.show
  const show = SHOW_VALUES.find((value) => value === rawShow) ?? 'both'
  const rawSeverity = query.severity
  const asked =
    rawSeverity === undefined ? [] : Array.isArray(rawSeverity) ? rawSeverity : [rawSeverity]
  const severities = CHANGE_SEVERITIES.filter((severity) => asked.includes(severity))
  return { show, severities }
}

/** One change as a row on this page: which route it is on, and where the reader stands. */
interface ChangeRow {
  readonly change: ChangeView
  readonly route: FeedRoute
  readonly relevance: ChangeRelevance | null
}

interface DisruptionRow {
  readonly disruption: DisruptionView
  readonly route: FeedRoute
  readonly relevance: DisruptionRelevance | null
}

/**
 * Still to come or still running. The same comparison `currentDisruptions` makes in the
 * database, applied to the follower's rows, which arrive with expired ones included.
 */
function notOver(disruption: DisruptionView, now: Date): boolean {
  const time = now.getTime()
  const ends = disruption.endsAt === null || disruption.endsAt.getTime() > time
  const unresolved = disruption.resolvedAt === null || disruption.resolvedAt.getTime() > time
  return ends && unresolved
}

const newestFirst = (a: ChangeRow, b: ChangeRow): number =>
  b.change.announcedAt.getTime() - a.change.announcedAt.getTime() ||
  b.change.id.localeCompare(a.change.id)

/** The follower's own rows across every route they follow, newest first. */
function followerRows(
  reports: readonly FollowedRouteReport[],
  now: Date,
): { changes: ChangeRow[]; disruptions: DisruptionRow[] } {
  const changes: ChangeRow[] = []
  const disruptions: DisruptionRow[] = []
  for (const { route, report } of reports) {
    for (const entry of report.changes) {
      changes.push({ change: entry.change, route, relevance: entry.relevance })
    }
    for (const entry of report.disruptions) {
      if (notOver(entry.disruption, now)) {
        disruptions.push({
          disruption: entry.disruption,
          route,
          relevance: entry.relevance,
        })
      }
    }
  }
  changes.sort(newestFirst)
  disruptions.sort(
    (a, b) =>
      b.disruption.startsAt.getTime() - a.disruption.startsAt.getTime() ||
      b.disruption.id.localeCompare(a.disruption.id),
  )
  return { changes, disruptions }
}

export async function UpdatesView({
  params,
  searchParams,
  tab,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<SearchParams>
  tab: UpdateTab
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)
  const query = await searchParams
  const { show, severities } = readFilters(query)

  const viewer = await currentViewer()
  const now = new Date()

  // Scoped by the session user id, like every other journey read (invariant 5). An anonymous
  // reader has no reports, and the two private tabs say what they would show instead.
  const reports = viewer === null ? [] : await followedRouteReports(viewer.id, { now })
  const followedIds = reports.map((entry) => entry.route.id)
  const mine = followerRows(reports, now)

  // Where the reader stands on a change, for the public tabs too: a row on "All" that sits on a
  // followed route carries the same note it carries on that route's Changes tab.
  const changeRelevanceById = new Map(mine.changes.map((row) => [row.change.id, row.relevance]))
  const disruptionRelevanceById = new Map(
    mine.disruptions.map((row) => [row.disruption.id, row.relevance]),
  )

  const bySeverity = <T extends { readonly severity: ChangeSeverity }>(item: T): boolean =>
    severities.length === 0 || severities.includes(item.severity)

  let changes: readonly ChangeRow[] = []
  let disruptions: readonly DisruptionRow[] = []
  const signedOutPrivateTab = viewer === null && (tab === 'journey' || tab === 'following')

  if (tab === 'all' || tab === 'elsewhere') {
    const excludeRouteIds = tab === 'elsewhere' ? followedIds : undefined
    const [feedChanges, feedDisruptions] = await Promise.all([
      show === 'disruptions'
        ? Promise.resolve([])
        : recentChanges({ excludeRouteIds, severities, limit: FEED_LIMIT }),
      show === 'changes'
        ? Promise.resolve([])
        : currentDisruptions({
            excludeRouteIds,
            severities,
            limit: FEED_LIMIT,
            now,
          }),
    ])
    changes = feedChanges.map((change) => ({
      change,
      route: change.route,
      relevance: changeRelevanceById.get(change.id) ?? null,
    }))
    disruptions = feedDisruptions.map((disruption) => ({
      disruption,
      route: disruption.route,
      relevance: disruptionRelevanceById.get(disruption.id) ?? null,
    }))
  } else if (!signedOutPrivateTab) {
    // "Affects me" keeps the rows that ask something of this reader: a caution, which
    // only a change on a step they have not finished, or one they said applies, can earn. The
    // same rule as the route page's "needs a look" count, so the two never disagree.
    const keepChange = (row: ChangeRow) =>
      bySeverity(row.change) && (tab === 'following' || row.relevance?.weight === 'caution')
    const keepDisruption = (row: DisruptionRow) =>
      bySeverity(row.disruption) && (tab === 'following' || row.relevance?.weight === 'caution')
    changes = show === 'disruptions' ? [] : mine.changes.filter(keepChange).slice(0, FEED_LIMIT)
    disruptions =
      show === 'changes' ? [] : mine.disruptions.filter(keepDisruption).slice(0, FEED_LIMIT)
  }

  const base = `/${locale}/updates`
  const tabs = UPDATE_TABS.map((id) => ({
    href: `${base}${TAB_PATH[id]}`,
    label: t.updates.tab[id],
    current: id === tab,
  }))
  const here = `${base}${TAB_PATH[tab]}`

  const filtered = show !== 'both' || severities.length > 0
  const filters = <FilterForm action={here} show={show} severities={severities} dictionary={t} />

  // Situations, not a score: how many rows the "Affects me" tab holds.
  const aheadChanges = mine.changes.filter((row) => row.relevance?.weight === 'caution').length
  const aheadDisruptions = mine.disruptions.filter(
    (row) => row.relevance?.weight === 'caution',
  ).length

  return (
    <>
      <h1 className="text-title font-semibold text-ink-900">{t.updates.title}</h1>
      <p className="mt-2 max-w-prose text-body text-ink-700">{t.updates.lede}</p>
      {tab === 'journey' || aheadChanges + aheadDisruptions === 0 ? null : (
        <p className="mt-1 text-body">
          <Link
            href={`${base}${TAB_PATH.journey}`}
            className="inline-flex min-h-11 items-center font-medium text-brand-700 underline underline-offset-2 hover:text-brand-900 lg:min-h-0"
          >
            {t.updates.ahead(aheadChanges, aheadDisruptions)}
          </Link>
        </p>
      )}

      <TabNav label={t.updates.tabsLabel} tabs={tabs} />

      {signedOutPrivateTab ? (
        <div className="mt-8">
          <EmptyState
            title={t.updates.signedOut[tab].title}
            body={t.updates.signedOut[tab].body}
            action={
              <LinkButton href={`/${locale}/signin?next=${encodeURIComponent(here)}`}>
                {t.auth.signIn}
              </LinkButton>
            }
          />
        </div>
      ) : (tab === 'journey' || tab === 'following') && reports.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title={t.updates.notFollowingTitle}
            body={t.updates.notFollowingBody}
            action={<LinkButton href={`/${locale}/routes`}>{t.landing.findMyRoute}</LinkButton>}
          />
        </div>
      ) : (
        <>
          {/* The list is the page. The filter is folded away, and open while one is in force. */}
          <div className="mt-2 border-hairline has-[details[open]]:border-b">
            <Disclosure summary={t.updates.filterTitle} open={filtered} className={DISCLOSURE}>
              <div className="pt-2 pb-6">{filters}</div>
            </Disclosure>
          </div>

          {tab === 'journey' && !filtered && changes.length + disruptions.length === 0 ? (
            <div className="mt-8">
              <EmptyState title={t.updates.nothingAheadTitle} body={t.updates.nothingAheadBody} />
            </div>
          ) : (
            <div className="mt-6 grid gap-12">
              {show === 'disruptions' ? null : (
                <ChangeSection
                  rows={changes}
                  locale={locale}
                  empty={severities.length > 0 ? t.updates.noneAtLevel : t.updates.noChanges}
                  dictionary={t}
                />
              )}
              {show === 'changes' ? null : (
                <DisruptionSection
                  rows={disruptions}
                  locale={locale}
                  now={now}
                  empty={severities.length > 0 ? t.updates.noneAtLevel : t.updates.noDisruptions}
                  dictionary={t}
                />
              )}
            </div>
          )}
        </>
      )}

      <p className="mt-12 text-meta text-ink-500">{t.updates.noAlerts}</p>
    </>
  )
}

/** Rows this far down are off the first screen, so they may arrive as the reader scrolls. */
const reveal = (index: number): string => (index < 4 ? '' : 'vx-reveal')

function ChangeSection({
  rows,
  locale,
  empty,
  dictionary: t,
}: {
  rows: readonly ChangeRow[]
  locale: string
  empty: string
  dictionary: Dictionary
}) {
  return (
    <section>
      <h2 className="text-section font-semibold text-ink-900">{t.updates.changesTitle}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-body text-ink-700">{empty}</p>
      ) : (
        <div className="mt-3">
          <ItemList>
            {rows.map((row, index) => (
              <ChangeItem
                key={row.change.id}
                change={row.change}
                locale={locale}
                dictionary={t}
                route={row.route}
                className={reveal(index)}
              >
                {row.relevance === null ? null : (
                  <RelevanceNote relevance={row.relevance} dictionary={t} />
                )}
                {/* Only the follower can say whether a narrow change applies (§13.3). */}
                {row.relevance?.askFollower === true ? (
                  <p className="text-meta">
                    <Link
                      href={`/${locale}/routes/${row.route.slug}/changes`}
                      className="inline-flex min-h-11 items-center text-brand-700 underline underline-offset-2 hover:text-brand-900 lg:min-h-9"
                    >
                      {t.updates.answerOnRoute}
                    </Link>
                  </p>
                ) : null}
              </ChangeItem>
            ))}
          </ItemList>
          {rows.length < FEED_LIMIT ? null : (
            <p className="mt-3 text-meta text-ink-500">{t.updates.limitNote(FEED_LIMIT)}</p>
          )}
        </div>
      )}
    </section>
  )
}

/** Its own section with its own heading: a disruption is never listed among changes (BR-27). */
function DisruptionSection({
  rows,
  locale,
  now,
  empty,
  dictionary: t,
}: {
  rows: readonly DisruptionRow[]
  locale: string
  now: Date
  empty: string
  dictionary: Dictionary
}) {
  return (
    <section>
      <h2 className="text-section font-semibold text-ink-900">{t.updates.disruptionsTitle}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-body text-ink-700">{empty}</p>
      ) : (
        <>
          <p className="mt-1 text-meta text-ink-700">{t.changes.disruptionsLede}</p>
          <div className="mt-3">
            <ItemList>
              {rows.map((row, index) => (
                <DisruptionItem
                  key={row.disruption.id}
                  disruption={row.disruption}
                  relevance={row.relevance ?? undefined}
                  dictionary={t}
                  now={now}
                  locale={locale}
                  route={row.route}
                  className={reveal(index)}
                />
              ))}
            </ItemList>
          </div>
        </>
      )}
    </section>
  )
}

/** A GET form, so a filtered list is a URL and works without a script. */
function FilterForm({
  action,
  show,
  severities,
  dictionary: t,
}: {
  action: string
  show: Show
  severities: readonly ChangeSeverity[]
  dictionary: Dictionary
}) {
  const option = 'flex min-h-11 cursor-pointer gap-2.5 text-meta text-ink-900 lg:min-h-9'
  const mark = 'size-4 shrink-0 accent-brand-700'

  return (
    <form method="get" action={action} className="grid gap-4">
      <fieldset>
        <legend className="text-meta font-medium text-ink-700">{t.updates.filterSeverity}</legend>
        <p className="text-meta text-ink-500">{t.changes.severityExplainer}</p>
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2 xl:grid-cols-4">
          {[...CHANGE_SEVERITIES].reverse().map((severity) => (
            <label key={severity} className={`items-start py-2 lg:py-1 ${option}`}>
              <input
                type="checkbox"
                name="severity"
                value={severity}
                defaultChecked={severities.includes(severity)}
                className={`mt-0.5 ${mark}`}
              />
              <span>
                {t.changes.severity[severity]}
                <span className="block text-ink-500">{t.changes.severityMeaning[severity]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
        <fieldset>
          <legend className="sr-only">{t.updates.filterType}</legend>
          <div className="flex flex-wrap gap-x-6">
            {SHOW_VALUES.map((value) => (
              <label key={value} className={`items-center ${option}`}>
                <input
                  type="radio"
                  name="show"
                  value={value}
                  defaultChecked={value === show}
                  className={mark}
                />
                {t.updates.type[value]}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className={submitClass('secondary')}>
          {t.updates.apply}
        </button>
        {show === 'both' && severities.length === 0 ? null : (
          <Link
            href={action}
            className="inline-flex min-h-11 items-center text-meta text-brand-700 underline underline-offset-2 hover:text-brand-900 lg:min-h-9"
          >
            {t.updates.clear}
          </Link>
        )}
      </div>
    </form>
  )
}
