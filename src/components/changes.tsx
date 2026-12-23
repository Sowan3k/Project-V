import Link from 'next/link'
import type { ReactNode } from 'react'

import { CONTROL, DISCLOSURE, submitClass } from '@/components/form-parts'
import { BeforeAfter, ChangedStages } from '@/components/shadow-compare'
import { ContributorLink, Disclosure, labelClass } from '@/components/ui'
import type { ChangeRelevance, DisruptionRelevance } from '@/domain/changes'
import { daysRemaining } from '@/domain/changes'
import type { ChangeSeverity } from '@/domain/enums'
import { ChangeSeverity as Severity, FOLLOWER_CHANGE_STANCES } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { countryName } from '@/lib/country-name'
import { dayLabel } from '@/lib/day-label'
import type { ChangeShadow, ChangeView, DisruptionView, FeedRoute } from '@/server/changes/read'
import type { RelevantChange } from '@/server/journeys/changes'

/**
 * Announced changes and temporary disruptions, as rows. The route's Changes tab and the Updates
 * page both draw them from here.
 */

/** Rows of one kind on one surface. */
export function ItemList({ children }: { children: ReactNode }) {
  return (
    <ul className="@container divide-y divide-hairline rounded-panel border border-hairline bg-surface px-5 shadow-panel">
      {children}
    </ul>
  )
}

/**
 * The contributor's judgement in a word. The levels differ by weight, not by a palette, and
 * only the one that can stop a plan takes the caution colour and a mark (§41.2, §10.4).
 */
export function SeverityWord({
  severity,
  dictionary: t,
}: {
  severity: ChangeSeverity
  dictionary: Dictionary
}) {
  const weight: Record<ChangeSeverity, string> = {
    critical: 'font-semibold text-caution-900',
    important: 'font-semibold text-ink-900',
    relevant: 'text-ink-700',
    informational: 'text-ink-500',
  }
  return (
    <span className={`inline-flex items-center gap-1.5 text-meta ${weight[severity]}`}>
      {severity === Severity.critical ? (
        <svg viewBox="0 0 12 12" width="13" height="13" aria-hidden="true" className="shrink-0">
          <path
            d="M6 1.5 L11 10.5 L1 10.5 Z M6 4.8 V7.2 M6 8.8 V8.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
      {t.changes.severity[severity]}
    </span>
  )
}

/** One stated fact. `label` is absent when the value speaks for itself. */
function Fact({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex gap-1.5">
      {label === undefined ? null : <dt className="text-ink-500">{label}</dt>}
      <dd className="text-ink-700">{children}</dd>
    </div>
  )
}

function ItemHead({
  title,
  severity,
  route,
  locale,
  quiet = false,
  dictionary: t,
}: {
  title: string
  severity: ChangeSeverity
  route?: FeedRoute
  locale: string
  quiet?: boolean
  dictionary: Dictionary
}) {
  return (
    <>
      <div className="flex flex-col gap-x-6 @xl:flex-row @xl:items-baseline @xl:justify-between">
        <h3
          className={`text-body font-semibold text-balance ${quiet ? 'text-ink-700' : 'text-ink-900'}`}
        >
          {title}
        </h3>
        <span className="shrink-0">
          <SeverityWord severity={severity} dictionary={t} />
        </span>
      </div>
      {route === undefined ? null : (
        <p className="text-meta">
          <Link
            href={`/${locale}/routes/${route.slug}/changes`}
            title={route.title}
            className="inline-flex min-h-11 items-center text-brand-700 underline underline-offset-2 hover:text-brand-900 lg:min-h-0"
          >
            {t.updates.between(
              countryName(route.originCountry),
              countryName(route.destinationCountry),
            )}
          </Link>
        </p>
      )}
    </>
  )
}

/**
 * One announced change. Both dates are shown and labelled, because the date a rule starts, not
 * the date it was typed in, decides whether it reaches somebody (BR-26, invariant 21).
 */
export function ChangeItem({
  change,
  locale,
  dictionary: t,
  route,
  className = '',
  children,
}: {
  change: ChangeView
  locale: string
  dictionary: Dictionary
  /** Given where one list holds many routes. */
  route?: FeedRoute
  className?: string
  children?: ReactNode
}) {
  return (
    <li className={`py-4 ${className}`}>
      <ItemHead
        title={change.title}
        severity={change.severity}
        route={route}
        locale={locale}
        dictionary={t}
      />
      <dl className="mt-1 flex flex-wrap gap-x-5 text-meta">
        {change.effectiveAt === null ? null : (
          <Fact label={t.changes.effectiveFrom}>{dayLabel(change.effectiveAt)}</Fact>
        )}
        <Fact label={t.changes.announcedOn}>{dayLabel(change.announcedAt)}</Fact>
        {change.stepLabel === null ? null : (
          <Fact label={t.changes.concerns}>{change.stepLabel}</Fact>
        )}
        {change.authorHandle === null ? null : (
          <Fact label={t.changes.announcedBy}>
            <ContributorLink handle={change.authorHandle} locale={locale} />
          </Fact>
        )}
      </dl>
      {change.detail === null ? null : (
        <p className="mt-2 max-w-prose text-body text-ink-700">{change.detail}</p>
      )}
      {children}
    </li>
  )
}

/**
 * Where a follower stands on a change: the position, then only the notes that are true. Nothing
 * here can say a finished step is undone (FR-30, §41.3, invariant 8).
 */
export function RelevanceNote({
  relevance,
  dictionary: t,
}: {
  relevance: ChangeRelevance
  dictionary: Dictionary
}) {
  const caution = relevance.weight === 'caution'
  return (
    <p className="mt-2 max-w-prose text-meta text-ink-700">
      <strong className={`font-semibold ${caution ? 'text-caution-900' : 'text-ink-900'}`}>
        {t.changes.bearing[relevance.bearing]}
      </strong>
      {relevance.notes.length > 0 ? '.' : null}
      {relevance.notes.map((note) => (
        <span key={note}> {t.changes.note[note]}</span>
      ))}
    </p>
  )
}

/** Asks the follower when a change is narrower than the route, instead of guessing (§13.3). */
function StanceControl({
  entry,
  locale,
  slug,
  routeId,
  action,
  clearAction,
  dictionary: t,
}: {
  entry: RelevantChange
  locale: string
  slug: string
  routeId: string
  action: (formData: FormData) => void | Promise<void>
  clearAction: (formData: FormData) => void | Promise<void>
  dictionary: Dictionary
}) {
  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="routeId" value={routeId} />
      <input type="hidden" name="changeId" value={entry.change.id} />
    </>
  )

  if (entry.stance !== null) {
    return (
      <form action={clearAction} className="mt-2 flex flex-wrap items-center gap-x-4 text-meta">
        {hidden}
        <span className="text-ink-900">{t.changes.stance[entry.stance]}</span>
        <button
          type="submit"
          className="min-h-11 text-brand-700 underline underline-offset-2 hover:text-brand-900 lg:min-h-9"
        >
          {t.changes.stanceClear}
        </button>
      </form>
    )
  }

  if (!entry.relevance.askFollower) return null

  return (
    <form action={action} className="mt-3">
      {hidden}
      <p className="text-meta text-ink-700">
        <span className="font-medium text-ink-900">{t.changes.stanceQuestion}</span>{' '}
        {t.changes.stanceHint}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {FOLLOWER_CHANGE_STANCES.map((stance) => (
          <button
            key={stance}
            type="submit"
            name="stance"
            value={stance}
            className={submitClass('secondary')}
          >
            {t.changes.stance[stance]}
          </button>
        ))}
      </div>
    </form>
  )
}

export function FollowerChangeList({
  entries,
  locale,
  slug,
  routeId,
  stanceAction,
  clearStanceAction,
  dictionary: t,
  exactChange,
}: {
  entries: readonly RelevantChange[]
  locale: string
  slug: string
  routeId: string
  stanceAction: (formData: FormData) => void | Promise<void>
  clearStanceAction: (formData: FormData) => void | Promise<void>
  dictionary: Dictionary
  /** Renders the announcement's own before and after. Supplied by the page, which can await. */
  exactChange?: (changeId: string) => ReactNode
}) {
  return (
    <ItemList>
      {entries.map((entry) => (
        <ChangeItem key={entry.change.id} change={entry.change} locale={locale} dictionary={t}>
          <RelevanceNote relevance={entry.relevance} dictionary={t} />
          <StanceControl
            entry={entry}
            locale={locale}
            slug={slug}
            routeId={routeId}
            action={stanceAction}
            clearAction={clearStanceAction}
            dictionary={t}
          />
          {exactChange?.(entry.change.id)}
        </ChangeItem>
      ))}
    </ItemList>
  )
}

/**
 * A temporary disruption: when, where, and which stage. It lies over the route and never edits
 * it, so it is always listed apart from changes (invariant 19, BR-27).
 */
export function DisruptionItem({
  disruption,
  relevance,
  dictionary: t,
  now,
  locale,
  route,
  className = '',
  children,
}: {
  disruption: DisruptionView
  relevance?: DisruptionRelevance
  dictionary: Dictionary
  now: Date
  locale: string
  route?: FeedRoute
  className?: string
  children?: ReactNode
}) {
  const upcoming = disruption.resolvedAt === null && disruption.startsAt.getTime() > now.getTime()
  const state = disruption.active
    ? t.changes.activeNow
    : disruption.resolvedAt !== null
      ? t.changes.disruptionResolved
      : upcoming
        ? t.changes.disruptionUpcoming
        : t.changes.disruptionEnded
  const remaining = disruption.active ? daysRemaining(disruption, now) : null
  const starts = dayLabel(disruption.startsAt)

  return (
    <li className={`py-4 ${className}`}>
      <ItemHead
        title={disruption.title}
        severity={disruption.severity}
        route={route}
        locale={locale}
        quiet={!disruption.active && !upcoming}
        dictionary={t}
      />
      <dl className="mt-1 flex flex-wrap gap-x-5 text-meta">
        <Fact>
          <span className={disruption.active ? 'font-semibold text-caution-900' : 'font-medium'}>
            {state}
          </span>
          {remaining === null ? null : `, ${t.changes.daysLeft(remaining)}`}
        </Fact>
        <Fact>
          {disruption.endsAt === null
            ? t.changes.disruptionOpenEnded(starts)
            : t.changes.disruptionWindow(starts, dayLabel(disruption.endsAt))}
        </Fact>
        {disruption.locationScope === null ? null : <Fact>{disruption.locationScope}</Fact>}
        {disruption.stepLabel === null ? null : (
          <Fact label={t.changes.concerns}>{disruption.stepLabel}</Fact>
        )}
      </dl>
      {relevance === undefined ||
      relevance.weight === null ||
      relevance.bearing === 'active' ? null : (
        <p
          className={`mt-2 text-meta font-semibold ${relevance.weight === 'caution' ? 'text-caution-900' : 'text-ink-900'}`}
        >
          {t.changes.disruptionBearing[relevance.bearing]}
        </p>
      )}
      {disruption.detail === null ? null : (
        <p className="mt-2 max-w-prose text-body text-ink-700">{disruption.detail}</p>
      )}
      {disruption.resolvedNote === null ? null : (
        <p className="mt-1 max-w-prose text-meta text-ink-700">{disruption.resolvedNote}</p>
      )}
      {children}
    </li>
  )
}

/** Ends a disruption before its date. The announced window stays as it was written (BR-08). */
export function ResolveDisruptionControl({
  disruptionId,
  locale,
  slug,
  action,
  dictionary: t,
}: {
  disruptionId: string
  locale: string
  slug: string
  action: (formData: FormData) => void | Promise<void>
  dictionary: Dictionary
}) {
  return (
    <Disclosure summary={t.changes.resolveDisruption} className={`mt-1 ${DISCLOSURE}`}>
      <form action={action} className="mt-1 flex flex-wrap items-end gap-3">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="disruptionId" value={disruptionId} />
        <label className={`min-w-0 flex-1 basis-60 ${labelClass('compact')}`}>
          {t.changes.resolveNote}
          <input type="text" name="resolvedNote" className={CONTROL} />
        </label>
        <button type="submit" className={submitClass('secondary')}>
          {t.changes.resolveSubmit}
        </button>
      </form>
    </Disclosure>
  )
}

/**
 * What an announcement did, read from the revisions it names and never guessed from dates
 * (FR-22). An announcement that names none shows nothing here.
 */
export function ExactChange({
  shadow,
  dictionary: t,
}: {
  shadow: ChangeShadow | null
  dictionary: Dictionary
}) {
  if (shadow === null) return null
  const rows = shadow.comparison.rows.some((row) => row.marks.length > 0)
  if (!rows && shadow.fieldChanges.length === 0) return null

  return (
    <Disclosure summary={t.changes.exactlyWhatChanged} className={`mt-1 ${DISCLOSURE}`}>
      <div className="mt-1 grid gap-3">
        {shadow.fieldChanges.length === 0 ? null : (
          <ul className="divide-y divide-hairline border-y border-hairline text-meta">
            {shadow.fieldChanges.map((entry) => (
              <li key={entry.revisionId} className="py-3">
                <BeforeAfter
                  from={entry.before ?? t.changes.valueAdded}
                  to={entry.after}
                  dictionary={t}
                />
              </li>
            ))}
          </ul>
        )}
        <ChangedStages
          before={shadow.before}
          after={shadow.after}
          comparison={shadow.comparison}
          dictionary={t}
        />
      </div>
    </Disclosure>
  )
}
