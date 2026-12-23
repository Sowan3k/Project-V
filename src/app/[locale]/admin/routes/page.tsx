import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'

import { QueueHead, WorkCell, WorkRow, WorkTable } from '@/components/admin/work-table'
import { PageCanvas } from '@/components/layout'
import { buttonClass, ContributorLink, FormField, inputClass } from '@/components/ui'
import { ROUTE_LIFECYCLE_STATES } from '@/domain/enums'
import { mergeCompatibility } from '@/domain/merge'
import { isLocale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { getDictionary } from '@/i18n/get-dictionary'
import { countryName } from '@/lib/country-name'
import { currentViewer } from '@/server/auth'
import {
  openDuplicateFlags,
  routesForMaintenance,
  type DuplicateFlagView,
  type MaintenanceRow,
} from '@/server/lifecycle/read'
import { NotAnAdministratorError, requireAdministrator } from '@/server/lifecycle/service'

import {
  mergeRoutesAction,
  resolveDuplicateFlagAction,
  runPeriodicReviewAction,
  setLifecycleStateAction,
  unmergeRouteAction,
} from '../actions-lifecycle'

/**
 * Never indexed. The page answers 404 to anyone but an administrator; this only stops an
 * indexed address from advertising that it exists.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const INPUT = inputClass('compact', 'max-lg:min-h-11')
const BUTTON = buttonClass('secondary', { size: 'compact', className: 'max-lg:min-h-11' })
const LINK =
  'font-medium text-brand-700 underline decoration-hairline underline-offset-2 hover:decoration-current'

/**
 * The administrator's periodic review (FR-40, FR-45, FR-46, FR-58, §19.2, §40.4).
 *
 * Ordered by age, with no follower column and no sort by one. Archiving is a state and a merge
 * is a pointer, so everything here can be undone and nothing here deletes. Everyone but an
 * administrator gets a plain not-found.
 */
export default async function AdminRoutesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const viewer = await currentViewer()
  if (!viewer) notFound()
  try {
    await requireAdministrator(viewer.id)
  } catch (error) {
    if (error instanceof NotAnAdministratorError) notFound()
    throw error
  }

  const [routes, flags] = await Promise.all([routesForMaintenance(), openDuplicateFlags()])

  return (
    <PageCanvas className="py-8">
      <QueueHead
        current="routes"
        locale={locale}
        dictionary={t}
        action={
          <form action={runPeriodicReviewAction} className="max-w-sm">
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" aria-describedby="review-hint" className={BUTTON}>
              {t.admin.runReview}
            </button>
            <p id="review-hint" className="mt-1 text-meta text-ink-500">
              {t.admin.runReviewHint}
            </p>
          </form>
        }
      />

      {flags.length === 0 ? null : (
        <section className="mt-8">
          <h2 className="text-section font-semibold tracking-tight text-ink-900">
            {t.admin.duplicatesTitle}
          </h2>
          <WorkTable
            label={t.admin.duplicatesTitle}
            columns={[
              { label: t.admin.flaggedRoutes, className: 'w-4/12' },
              { label: t.admin.flagNote },
              { label: t.admin.flaggedBy, className: 'w-2/12' },
              { label: t.admin.decision, className: 'w-3/12' },
            ]}
          >
            {flags.map((flag) => (
              <FlagRow key={flag.id} flag={flag} locale={locale} dictionary={t} />
            ))}
          </WorkTable>
          <h2 className="mt-12 text-section font-semibold tracking-tight text-ink-900">
            {t.admin.allRoutes}
          </h2>
        </section>
      )}

      {routes.length === 0 ? (
        <p className="mt-6 text-body text-ink-900">{t.admin.routesEmpty}</p>
      ) : (
        <WorkTable
          label={t.admin.routesTitle}
          columns={[
            { label: t.admin.route },
            { label: t.admin.stages, className: 'w-1/12' },
            { label: t.admin.standing, className: 'w-3/12' },
            { label: t.admin.lastChange, className: 'w-2/12' },
            { label: t.admin.manage, className: 'w-2/12' },
          ]}
        >
          {routes.map((route) => (
            <RouteMaintenanceRow
              key={route.id}
              route={route}
              routes={routes}
              locale={locale}
              dictionary={t}
            />
          ))}
        </WorkTable>
      )}
    </PageCanvas>
  )
}

function FlagRow({
  flag,
  locale,
  dictionary: t,
}: {
  flag: DuplicateFlagView
  locale: string
  dictionary: Dictionary
}) {
  return (
    <WorkRow>
      <WorkCell>
        <ul className="space-y-1">
          <li>
            <Link href={`/${locale}/routes/${flag.routeSlug}`} className={LINK}>
              {flag.routeTitle}
            </Link>
          </li>
          <li>
            <Link href={`/${locale}/routes/${flag.duplicateOfSlug}`} className={LINK}>
              {flag.duplicateOfTitle}
            </Link>
          </li>
        </ul>
      </WorkCell>
      <WorkCell className="wrap-anywhere">{flag.note}</WorkCell>
      <WorkCell label={t.admin.flaggedBy}>
        <ContributorLink handle={flag.flaggedByHandle} locale={locale} />{' '}
        <span className="whitespace-nowrap text-ink-500 tabular-nums">
          {flag.createdAt.toISOString().slice(0, 10)}
        </span>
      </WorkCell>
      <WorkCell>
        <form action={resolveDuplicateFlagAction} className="grid gap-2">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="flagId" value={flag.id} />
          <FormField label={t.admin.mergeNote} size="compact">
            <input type="text" name="resolutionNote" className={INPUT} />
          </FormField>
          <button type="submit" className={`${BUTTON} justify-self-start`}>
            {t.admin.notDuplicate}
          </button>
        </form>
      </WorkCell>
    </WorkRow>
  )
}

function RouteMaintenanceRow({
  route,
  routes,
  locale,
  dictionary: t,
}: {
  route: MaintenanceRow
  routes: readonly MaintenanceRow[]
  locale: string
  dictionary: Dictionary
}) {
  // Routes with the same origin, destination and study level. `mergeRoutes` refuses any other
  // pair on the server, so this list is a convenience and not the rule.
  const candidates = routes
    .filter((other) => other.id !== route.id)
    .map((other) => ({ other, ...mergeCompatibility(route, other) }))
    .filter((candidate) => candidate.compatible)

  const survivor = routes.find((other) => other.slug === route.mergedIntoSlug)
  const formsId = `manage-${route.id}`

  return (
    <WorkRow
      more={
        <td id={formsId} colSpan={5} className="block px-4 pt-1 pb-5 @3xl:table-cell">
          <div className="grid gap-x-10 gap-y-6 @3xl:grid-cols-2">
            <form action={setLifecycleStateAction} className="grid content-start gap-2">
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="routeId" value={route.id} />
              <FormField label={t.admin.standing} size="compact">
                <select name="lifecycleState" defaultValue={route.lifecycleState} className={INPUT}>
                  {ROUTE_LIFECYCLE_STATES.map((state) => (
                    <option key={state} value={state}>
                      {t.routeLifecycle[state]}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={t.admin.stateNote} size="compact">
                <input type="text" name="stateNote" className={INPUT} />
              </FormField>
              <button type="submit" className={`${BUTTON} justify-self-start`}>
                {t.admin.setState}
              </button>
            </form>

            {route.mergedIntoSlug !== null ? (
              <form action={unmergeRouteAction} className="self-start">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="routeId" value={route.id} />
                <button type="submit" className={BUTTON}>
                  {t.admin.unmergeSubmit}
                </button>
              </form>
            ) : candidates.length === 0 ? null : (
              <form action={mergeRoutesAction} className="grid content-start gap-2">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="duplicateRouteId" value={route.id} />
                <FormField label={t.admin.mergeInto} size="compact">
                  {/* A different mechanism or intake is named, not hidden: whether that makes a
                      different route is for the person deciding (src/domain/merge.ts). */}
                  <select name="canonicalRouteId" className={INPUT}>
                    <option value="">{t.admin.mergePick}</option>
                    {candidates.map(({ other, cautions }) => (
                      <option key={other.id} value={other.id}>
                        {other.title}
                        {cautions.length === 0
                          ? ''
                          : ` (${cautions.map((c) => t.admin.mergeCaution[c]).join(', ')})`}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label={t.admin.mergeNote} size="compact">
                  <input type="text" name="mergeNote" className={INPUT} />
                </FormField>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <button type="submit" className={BUTTON}>
                    {t.admin.mergeSubmit}
                  </button>
                  <p className="flex-1 basis-56 text-ink-500">{t.admin.mergeExplainer}</p>
                </div>
              </form>
            )}
          </div>
        </td>
      }
    >
      <WorkCell>
        <Link href={`/${locale}/routes/${route.slug}`} className={LINK}>
          {t.route.betweenCountries(countryName(route.originCountry), countryName(route.destinationCountry))}
        </Link>
        <p>{route.title}</p>
      </WorkCell>
      <WorkCell label={t.admin.stages} className="tabular-nums">
        {route.stageCount}
      </WorkCell>
      <WorkCell label={t.admin.standing}>
        {t.routeLifecycle[route.lifecycleState]}
        {route.mergedIntoSlug === null ? null : (
          <p>{t.admin.mergedInto(survivor?.title ?? route.mergedIntoSlug)}</p>
        )}
      </WorkCell>
      <WorkCell label={t.admin.lastChange} className="tabular-nums">
        {route.lastChangedAt.toISOString().slice(0, 10)}
      </WorkCell>
      <WorkCell className="@3xl:py-2">
        {/* Opens the row below it, through `:has()` in WorkRow, so the forms get the full width
            of the table without a script. */}
        <details className="group/manage">
          <summary
            aria-controls={formsId}
            className={`${BUTTON} vx-press cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
          >
            {t.admin.manage}
            <span className="sr-only">{route.title}</span>
            <svg
              viewBox="0 0 12 12"
              width="12"
              height="12"
              aria-hidden="true"
              className="transition-transform group-open/manage:rotate-180"
            >
              <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </summary>
        </details>
      </WorkCell>
    </WorkRow>
  )
}
