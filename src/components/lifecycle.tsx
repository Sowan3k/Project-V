import Link from 'next/link'

import { CONTROL, DISCLOSURE, FORM, submitClass } from '@/components/form-parts'
import { buttonClass, ContributorLink, Disclosure, FormField } from '@/components/ui'
import { RouteLifecycleState } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import type { LifecycleEventView } from '@/server/lifecycle/read'
import type { RouteDetail } from '@/server/routes/read'

/**
 * A route's standing, merges and duplicate flags, as a reader sees them. FR-11, FR-38 to
 * FR-40, FR-45, FR-58. A quiet route is explained, never warned about (BR-10, invariant 23).
 */

/** Only states a reader could misread are explained. The rest speak through the passport. */
const EXPLAINED: Partial<Record<RouteLifecycleState, keyof Dictionary['lifecycle']>> = {
  [RouteLifecycleState.quiet]: 'quietExplainer',
  [RouteLifecycleState.dormant]: 'dormantExplainer',
  [RouteLifecycleState.stale]: 'staleExplainer',
  [RouteLifecycleState.archived]: 'archivedExplainer',
}

export function LifecycleNote({
  state,
  dictionary: t,
}: {
  state: RouteLifecycleState
  dictionary: Dictionary
}) {
  const key = EXPLAINED[state]
  if (key === undefined) return null
  const text = t.lifecycle[key]
  if (typeof text !== 'string') return null

  return (
    <p className="mt-2 text-meta text-ink-500">
      <span className="font-medium text-ink-700">{t.routeLifecycle[state]}.</span> {text}
    </p>
  )
}

/** Points a merged route at the one that replaced it. Everything below still works (§40.4). */
export function MergedNotice({
  route,
  locale,
  dictionary: t,
}: {
  route: RouteDetail
  locale: string
  dictionary: Dictionary
}) {
  if (route.mergedInto === null) return null

  return (
    <section className="mt-3 text-body text-ink-700">
      <h2 className="text-panel font-semibold text-ink-900">{t.lifecycle.mergedTitle}</h2>
      <p className="mt-1">
        {t.lifecycle.mergedBody(route.mergedInto.title)} {t.lifecycle.mergedNothingLost}
      </p>
      <Link
        href={`/${locale}/routes/${route.mergedInto.slug}`}
        className={buttonClass('secondary', {
          size: 'compact',
          className: 'mt-2 max-lg:min-h-11',
        })}
      >
        {t.lifecycle.mergedGoTo}
      </Link>
    </section>
  )
}

/** What was merged into this route. */
export function MergedFromList({
  routes,
  locale,
  dictionary: t,
}: {
  routes: readonly { slug: string; title: string; mergedAt: Date | null }[]
  locale: string
  dictionary: Dictionary
}) {
  if (routes.length === 0) return null

  return (
    <section className="mt-6">
      <h2 className="text-panel font-semibold text-ink-900">{t.lifecycle.mergedFromTitle}</h2>
      <ul className="mt-2 divide-y divide-hairline border-y border-hairline">
        {routes.map((route) => (
          <li key={route.slug} className="py-2 text-body text-ink-700">
            <Link
              href={`/${locale}/routes/${route.slug}`}
              className="text-brand-700 underline decoration-hairline underline-offset-2 hover:decoration-current"
            >
              {route.title}
            </Link>
            {route.mergedAt === null ? null : (
              <span className="text-meta text-ink-500"> {route.mergedAt.toISOString().slice(0, 10)}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** How a route's standing has moved (FR-11, §19). An automatic change says so. */
export function LifecycleHistory({
  events,
  locale,
  dictionary: t,
}: {
  events: readonly LifecycleEventView[]
  locale: string
  dictionary: Dictionary
}) {
  if (events.length === 0) return null

  return (
    <section className="mt-6">
      <h2 className="text-panel font-semibold text-ink-900">{t.lifecycle.historyTitle}</h2>
      <ul className="mt-2 divide-y divide-hairline border-y border-hairline">
        {events.map((event) => (
          <li key={event.id} className="py-2">
            <p className="text-body text-ink-900">
              {t.routeLifecycle[event.fromState]} <span aria-hidden="true">→</span>{' '}
              {t.routeLifecycle[event.toState]}
            </p>
            <p className="text-meta text-ink-500">
              {event.createdAt.toISOString().slice(0, 10)} · {reasonLabel(event.reason, t)} ·{' '}
              {/* An automatic transition has no actor, and says so rather than naming one. */}
              <ContributorLink
                handle={event.actorHandle}
                locale={locale}
                fallback={t.lifecycle.historyAutomatic}
              />
            </p>
            {event.note === null ? null : (
              <p className="mt-1 text-meta text-ink-700">{event.note}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Reasons are plain strings owned by the domain. An unknown one shows as itself. */
function reasonLabel(reason: string, t: Dictionary): string {
  const labels: Record<string, string> = t.lifecycle.reason
  return labels[reason] ?? reason
}

/** Flag a route as the same journey as another. A person compares them (§40.4, FR-40). */
export function FlagDuplicateForm({
  route,
  candidates,
  locale,
  signedIn,
  action,
  dictionary: t,
}: {
  route: { id: string; slug: string }
  candidates: readonly { id: string; title: string }[]
  locale: string
  signedIn: boolean
  action: (formData: FormData) => void | Promise<void>
  dictionary: Dictionary
}) {
  if (candidates.length === 0) return null

  if (!signedIn) {
    return (
      <p className="mt-2 text-meta">
        <Link
          href={`/${locale}/signin?next=${encodeURIComponent(`/${locale}/routes/${route.slug}`)}`}
          className="inline-flex min-h-11 items-center text-brand-700 underline decoration-hairline underline-offset-2 hover:decoration-current lg:min-h-9"
        >
          {t.lifecycle.signInToFlag}
        </Link>
      </p>
    )
  }

  return (
    <Disclosure summary={t.lifecycle.flagDuplicate} className={`mt-2 ${DISCLOSURE}`}>
      <form action={action} className={FORM}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="slug" value={route.slug} />
        <input type="hidden" name="routeId" value={route.id} />

        {/* §40.1: similar routes can be different journeys. */}
        <p className="text-meta text-ink-700">{t.lifecycle.flagDuplicateHint}</p>

        <FormField label={t.lifecycle.flagDuplicateOf} size="compact">
          <select name="duplicateOfId" required defaultValue="" className={CONTROL}>
            <option value="" disabled>
              {t.contribute.chooseOne}
            </option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.title}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label={t.lifecycle.flagDuplicateNote} size="compact">
          <textarea name="duplicateNote" rows={2} className={CONTROL} />
        </FormField>

        <button type="submit" className={submitClass()}>
          {t.lifecycle.flagDuplicateSubmit}
        </button>
      </form>
    </Disclosure>
  )
}
