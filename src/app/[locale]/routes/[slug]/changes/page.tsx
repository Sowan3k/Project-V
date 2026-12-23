import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { ReactNode } from 'react'

import {
  ChangeItem,
  DisruptionItem,
  ExactChange,
  FollowerChangeList,
  ItemList,
  ResolveDisruptionControl,
} from '@/components/changes'
import { CONTROL, DISCLOSURE, FORM, numberedSteps, submitClass } from '@/components/form-parts'
import { RouteContext } from '@/components/route-context'
import { ShadowCompare } from '@/components/shadow-compare'
import { Disclosure, FormField } from '@/components/ui'
import type { DisruptionRelevance } from '@/domain/changes'
import { CHANGE_SEVERITIES, ROUTE_CHANGE_KINDS } from '@/domain/enums'
import { isLocale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { getDictionary } from '@/i18n/get-dictionary'
import { dayLabel } from '@/lib/day-label'
import { currentViewer } from '@/server/auth'
import {
  changesForRoute,
  disruptionsForRoute,
  lastChangePoint,
  recentRevisionsForRoute,
  shadowForChange,
  shadowSince,
  type DisruptionView,
} from '@/server/changes/read'
import { followerChangeReport } from '@/server/journeys/changes'
import { getRouteBySlug, type RouteDetail } from '@/server/routes/read'

import {
  announceChangeAction,
  clearChangeStanceAction,
  recordDisruptionAction,
  resolveDisruptionAction,
  setChangeStanceAction,
} from './actions'

/**
 * The Changes tab: what moved, first in one sentence, then stage by stage (FR-22, FR-28, FR-77).
 *
 * A follower's comparison starts from the day they began following (§14.2). Everyone else's
 * starts from the route's last change, and `?at=` picks any other day.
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
    title: t.meta.routeChanges(route.title),
    description: route.summary ?? t.meta.description,
  }
}

export default async function RouteChangesPage({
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
  if (route === null) notFound()

  const viewer = await currentViewer()
  const now = new Date()
  const query = await searchParams
  const version = chosenVersion(query.at, route.createdAt, now)
  const here = `/${locale}/routes/${slug}/changes`

  // The follower-scoped read takes a user id and filters on it; the anonymous one takes no
  // identity at all. Two functions in two directories, on opposite sides of the privacy line.
  const report = viewer === null ? null : await followerChangeReport(viewer.id, route.id, { now })
  const announced = report === null ? await changesForRoute(route.id) : []
  const disruptions: readonly {
    disruption: DisruptionView
    relevance?: DisruptionRelevance
  }[] =
    report === null
      ? (await disruptionsForRoute(route.id, { now })).map((disruption) => ({
          disruption,
        }))
      : report.disruptions
  const noChanges = (report === null ? announced : report.changes).length === 0

  const since =
    version.kind === 'chosen'
      ? version.at
      : report === null
        ? await lastChangePoint(route.id)
        : report.startedAt
  const shadow = since === null ? null : await shadowSince(route.id, since)

  return (
    <RouteContext route={route} dictionary={t} locale={locale} tab="changes">
      <div className="grid gap-12">
        <section className="grid gap-6">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
            <div className="min-w-0 max-w-prose">
              <h2 className="text-section font-semibold text-ink-900">{t.changes.title}</h2>
              <p className="mt-2 text-body text-ink-700">
                {shadow === null || since === null ? (
                  t.changes.nothingYet
                ) : (
                  <>
                    {t.changes.scale(
                      {
                        ...shadow.comparison.scale,
                        fields: shadow.fieldsChanged,
                        rewired: shadow.comparison.structureChanged,
                      },
                      dayLabel(since),
                    )}
                    {shadow.fieldsChanged === 0 ? null : (
                      <>
                        {' '}
                        <Link
                          href={`/${locale}/routes/${slug}/history`}
                          className="whitespace-nowrap text-brand-700 underline underline-offset-2 hover:text-brand-900"
                        >
                          {t.changes.seeHistory}
                        </Link>
                      </>
                    )}
                  </>
                )}
              </p>
              {/* FR-30, invariant 8: a change to the route never touches a follower's record. */}
              {report === null ? null : (
                <p className="mt-1 text-meta text-pretty text-ink-700">
                  <strong className="font-semibold text-ink-900">
                    {t.changes.needsAttention(report.needsAttention)}
                  </strong>{' '}
                  {t.changes.progressUntouched}
                </p>
              )}
            </div>
            <VersionPicker
              action={here}
              version={version}
              createdAt={route.createdAt}
              now={now}
              dictionary={t}
            />
          </div>

          {shadow === null || since === null ? null : (
            <ShadowCompare
              before={shadow.before}
              after={shadow.after}
              comparison={shadow.comparison}
              beforeLabel={t.changes.routeOn(dayLabel(since))}
              dictionary={t}
            />
          )}
        </section>

        <div className="grid items-start gap-12 xl:grid-cols-2">
          <section className="min-w-0">
            <h2 className="text-panel font-semibold text-ink-900">{t.changes.announcedTitle}</h2>
            {noChanges ? null : (
              <p className="mt-1 text-meta text-ink-700">
                <strong className="font-semibold text-ink-900">{t.updates.filterSeverity}.</strong>{' '}
                {t.changes.severityExplainer}
              </p>
            )}
            <div className="mt-3">
              {noChanges ? (
                <p className="text-body text-ink-700">{t.changes.noAnnouncements}</p>
              ) : report === null ? (
                <ItemList>
                  {announced.map((change) => (
                    <ChangeItem key={change.id} change={change} locale={locale} dictionary={t}>
                      <ExactChangeFor changeId={change.id} dictionary={t} />
                    </ChangeItem>
                  ))}
                </ItemList>
              ) : (
                <FollowerChangeList
                  entries={report.changes}
                  locale={locale}
                  slug={slug}
                  routeId={route.id}
                  stanceAction={setChangeStanceAction}
                  clearStanceAction={clearChangeStanceAction}
                  dictionary={t}
                  exactChange={(changeId) => <ExactChangeFor changeId={changeId} dictionary={t} />}
                />
              )}
            </div>
          </section>

          <section className="min-w-0">
            <h2 className="text-panel font-semibold text-ink-900">{t.changes.disruptionsTitle}</h2>
            {disruptions.length === 0 ? (
              <p className="mt-3 text-body text-ink-700">{t.changes.noDisruptions}</p>
            ) : (
              <>
                <p className="mt-1 text-meta text-ink-700">{t.changes.disruptionsLede}</p>
                <div className="mt-3">
                  <ItemList>
                    {disruptions.map(({ disruption, relevance }) => (
                      <DisruptionItem
                        key={disruption.id}
                        disruption={disruption}
                        relevance={relevance}
                        locale={locale}
                        dictionary={t}
                        now={now}
                      >
                        {/* Anybody signed in may say it is over. Following is not required. */}
                        {viewer === null || !disruption.active ? null : (
                          <ResolveDisruptionControl
                            disruptionId={disruption.id}
                            locale={locale}
                            slug={slug}
                            action={resolveDisruptionAction}
                            dictionary={t}
                          />
                        )}
                      </DisruptionItem>
                    ))}
                  </ItemList>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="grid gap-4">
          {viewer === null ? (
            <p className="text-meta">
              <Link
                href={`/${locale}/signin?next=${encodeURIComponent(here)}`}
                className="inline-flex min-h-11 items-center text-brand-700 underline underline-offset-2 hover:text-brand-900"
              >
                {t.changes.signInToRecord}
              </Link>
            </p>
          ) : (
            <RecordForms route={route} locale={locale} slug={slug} dictionary={t} />
          )}
          <p className="text-meta text-ink-500">{t.updates.noAlerts}</p>
        </div>
      </div>
    </RouteContext>
  )
}

/* ── Any past version, by date ─────────────────────────────────────────────────────────── */

type Version =
  | { readonly kind: 'default' }
  | { readonly kind: 'chosen'; readonly at: Date; readonly label: string }
  | { readonly kind: 'refused'; readonly asked: string }

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * What `?at=` asked for: a day, read as the end of that day in UTC. Anything that is not a real
 * day between the route's creation and today is refused out loud, never quietly replaced.
 */
function chosenVersion(raw: string | string[] | undefined, createdAt: Date, now: Date): Version {
  const asked = Array.isArray(raw) ? raw[0] : raw
  if (asked === undefined || asked === '') return { kind: 'default' }
  if (!ISO_DAY.test(asked)) return { kind: 'refused', asked }
  const at = new Date(`${asked}T23:59:59.999Z`)
  if (Number.isNaN(at.getTime()) || at.toISOString().slice(0, 10) !== asked) {
    return { kind: 'refused', asked }
  }
  const createdDay = createdAt.toISOString().slice(0, 10)
  const today = now.toISOString().slice(0, 10)
  if (asked < createdDay || asked > today) return { kind: 'refused', asked }
  return { kind: 'chosen', at, label: asked }
}

function VersionPicker({
  action,
  version,
  createdAt,
  now,
  dictionary: t,
}: {
  action: string
  version: Version
  createdAt: Date
  now: Date
  dictionary: Dictionary
}) {
  return (
    <form method="get" action={action} className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <label className="flex items-center gap-3 text-meta font-medium whitespace-nowrap text-ink-900">
        {t.changes.versionPickerLabel}
        <input
          type="date"
          name="at"
          required
          min={createdAt.toISOString().slice(0, 10)}
          max={now.toISOString().slice(0, 10)}
          defaultValue={version.kind === 'chosen' ? version.label : undefined}
          className={`${CONTROL} mt-0!`}
        />
      </label>
      <button type="submit" className={submitClass('secondary')}>
        {t.changes.versionPickerSubmit}
      </button>
      {version.kind === 'default' ? null : (
        <Link
          href={action}
          className="inline-flex min-h-11 items-center text-meta text-brand-700 underline underline-offset-2 hover:text-brand-900 lg:min-h-9"
        >
          {t.changes.versionPickerReset}
        </Link>
      )}
      {version.kind !== 'refused' ? null : (
        <p className="w-full text-meta text-caution-900">{t.changes.versionRefused}</p>
      )}
    </form>
  )
}

/** Fetches the edits one announcement names, so each is read on its own. */
async function ExactChangeFor({
  changeId,
  dictionary: t,
}: {
  changeId: string
  dictionary: Dictionary
}) {
  return <ExactChange shadow={await shadowForChange(changeId)} dictionary={t} />
}

/* ── Contributing ──────────────────────────────────────────────────────────────────────── */

/**
 * Two forms on purpose: a permanent change and a temporary disruption are different records
 * (invariant 19, BR-27). Both go live when they are sent; there is no approval step.
 */
async function RecordForms({
  route,
  locale,
  slug,
  dictionary: t,
}: {
  route: RouteDetail
  locale: string
  slug: string
  dictionary: Dictionary
}) {
  const recentRevisions = await recentRevisionsForRoute(route.id)

  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="routeId" value={route.id} />
    </>
  )
  const stepOptions = numberedSteps(route.graph).map((step) => (
    <option key={step.id} value={step.id}>
      {step.ordinal}. {step.label}
    </option>
  ))
  const severityOptions = CHANGE_SEVERITIES.map((severity) => (
    <option key={severity} value={severity}>
      {t.changes.severity[severity]}
    </option>
  ))
  const pair = (children: ReactNode) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>

  return (
    <section className="divide-y divide-hairline border-y border-hairline">
      <Disclosure summary={t.changes.announceHeading} className={DISCLOSURE}>
        <form action={announceChangeAction} className={`${FORM} max-w-2xl`}>
          {hidden}
          <p className="text-meta text-ink-700">{t.changes.announceHint}</p>
          <FormField size="compact" label={t.changes.fieldTitle}>
            <input type="text" name="changeTitle" required className={CONTROL} />
          </FormField>
          <FormField size="compact" label={t.changes.fieldDetail}>
            <textarea name="changeDetail" rows={2} className={CONTROL} />
          </FormField>
          {pair(
            <>
              <FormField size="compact" label={t.changes.fieldKind}>
                <select name="changeKind" className={CONTROL}>
                  {ROUTE_CHANGE_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {t.changes.kind[kind]}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField size="compact" label={t.changes.fieldSeverity}>
                <select name="changeSeverity" className={CONTROL}>
                  {severityOptions}
                </select>
              </FormField>
              <FormField size="compact" label={t.changes.fieldStep}>
                <select name="changeStepId" className={CONTROL}>
                  <option value="">{t.changes.wholeRoute}</option>
                  {stepOptions}
                </select>
              </FormField>
              <FormField size="compact" label={t.changes.fieldEffective}>
                <input type="date" name="effectiveAt" className={CONTROL} />
              </FormField>
            </>,
          )}
          {/* The contributor names the edits. They are never guessed from which is newest. */}
          <Disclosure summary={t.changes.fieldDescribes} className={DISCLOSURE}>
            {recentRevisions.length === 0 ? (
              <p className="text-meta text-ink-700">{t.changes.describesNone}</p>
            ) : (
              <fieldset>
                <legend className="mb-1 text-meta text-ink-700">
                  {t.changes.fieldDescribesHint}
                </legend>
                {recentRevisions.map((option) => (
                  <label
                    key={option.revisionId}
                    className="flex min-h-11 cursor-pointer items-start gap-2.5 py-2 text-meta text-ink-900 lg:min-h-9 lg:py-1.5"
                  >
                    <input
                      type="checkbox"
                      name="describesRevision"
                      value={`${option.kind}:${option.revisionId}`}
                      className="mt-0.5 size-4 shrink-0 accent-brand-700"
                    />
                    <span className="min-w-0">
                      {t.changes.describesKind[option.kind]}: {option.label}{' '}
                      <span className="text-ink-500">{dayLabel(option.createdAt)}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </Disclosure>
          <button type="submit" className={submitClass()}>
            {t.changes.submitAnnounce}
          </button>
        </form>
      </Disclosure>

      <Disclosure summary={t.changes.disruptHeading} className={DISCLOSURE}>
        <form action={recordDisruptionAction} className={`${FORM} max-w-2xl`}>
          {hidden}
          <p className="text-meta text-ink-700">{t.changes.disruptHint}</p>
          <FormField size="compact" label={t.changes.fieldTitle}>
            <input type="text" name="disruptionTitle" required className={CONTROL} />
          </FormField>
          <FormField size="compact" label={t.changes.fieldDetail}>
            <textarea name="disruptionDetail" rows={2} className={CONTROL} />
          </FormField>
          {pair(
            <>
              <FormField size="compact" label={t.changes.fieldStarts}>
                <input type="date" name="startsAt" required className={CONTROL} />
              </FormField>
              <FormField size="compact" label={t.changes.fieldEnds}>
                <input type="date" name="endsAt" className={CONTROL} />
              </FormField>
              <FormField size="compact" label={t.changes.fieldLocation}>
                <input
                  type="text"
                  name="locationScope"
                  placeholder={t.changes.locationPlaceholder}
                  className={CONTROL}
                />
              </FormField>
              <FormField size="compact" label={t.changes.fieldStep}>
                <select name="disruptionStepId" className={CONTROL}>
                  <option value="">{t.changes.wholeRoute}</option>
                  {stepOptions}
                </select>
              </FormField>
              <FormField size="compact" label={t.changes.fieldSeverity}>
                <select name="disruptionSeverity" className={CONTROL}>
                  {severityOptions}
                </select>
              </FormField>
            </>,
          )}
          <button type="submit" className={submitClass()}>
            {t.changes.submitDisrupt}
          </button>
        </form>
      </Disclosure>
    </section>
  )
}
