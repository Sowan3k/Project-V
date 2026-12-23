import { Disclosure } from '@/components/ui'
import { classifyLink } from '@/domain/links'
import type { FieldApplicability, LinkTrustClass } from '@/domain/enums'
import { FieldApplicability as Applicability } from '@/domain/enums'
import {
  fieldSignals,
  RECENT_ACTIVITY_WINDOW_DAYS,
  routePassport,
  type FieldGroupId,
  type FieldTrustInput,
  type RouteCautionId,
  type RouteTrustInput,
} from '@/domain/trust'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { countryName } from '@/lib/country-name'

/**
 * How far to trust a route or one piece of information, in words. What it says is decided in
 * `src/domain/trust.ts`. Attention colour is kept for a claim that is disputed, out of date,
 * uncorroborated or withheld. Scope, source and dates are plain text (FR-49, FR-70, FR-81).
 */

/** Decorative: the words beside it carry the meaning (§10.4). */
function CautionIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="mt-1 size-3.5 shrink-0 fill-caution-500"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 1.6 15 14H1L8 1.6Zm0 4.1a.75.75 0 0 0-.75.75v3a.75.75 0 0 0 1.5 0v-3A.75.75 0 0 0 8 5.7Zm0 6.9a.85.85 0 1 0 0-1.7.85.85 0 0 0 0 1.7Z" />
    </svg>
  )
}

/** One caution: icon plus words. Never colour alone. */
export function Caution({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 text-meta text-caution-900">
      <CautionIcon />
      <span>{children}</span>
    </p>
  )
}

const LINK =
  'text-brand-700 underline decoration-hairline underline-offset-2 transition-colors hover:text-brand-900 hover:decoration-current'

/** What the reader must know before relying on this value. Nothing in the ordinary case. */
export function FieldSignals({
  input,
  dictionary: t,
  now,
}: {
  input: FieldTrustInput
  dictionary: Dictionary
  now: Date
}) {
  const cautions = fieldSignals(input, now).filter(
    (signal) => signal.weight === 'caution' && signal.id !== 'narrow_scope',
  )
  if (cautions.length === 0) return null
  return (
    <div className="mt-1.5 space-y-1">
      {cautions.map((signal) => (
        <Caution key={signal.id}>{t.trust.fieldSignal[signal.id]}</Caution>
      ))}
    </div>
  )
}

/** Whom the claim covers, when that is narrower than the route (FR-81). */
export function FieldScope({
  scopes,
  originCountry,
  dictionary: t,
}: {
  scopes: readonly FieldApplicability[]
  originCountry: string
  dictionary: Dictionary
}) {
  const notes = scopes.flatMap((scope) => {
    if (scope === Applicability.route_wide) return []
    if (scope === Applicability.origin_specific) {
      return t.trust.scopeNote.origin_specific(countryName(originCountry))
    }
    return t.trust.scopeNote[scope]
  })
  if (notes.length === 0) return null
  return <p className="mt-1 text-meta text-ink-700">{notes.join('. ')}</p>
}

/** The quiet line under a value: the exact source class, when it was confirmed, its age. */
export function FieldContext({
  input,
  dictionary: t,
  now,
}: {
  input: FieldTrustInput
  dictionary: Dictionary
  now: Date
}) {
  const parts: string[] = [
    t.sourceClass[input.sourceClass],
    input.lastConfirmedAt === null
      ? t.route.neverConfirmed
      : `${t.route.lastConfirmed} ${isoDate(input.lastConfirmedAt)}`,
    ...fieldSignals(input, now)
      .filter((signal) => signal.weight === 'context' && signal.id !== 'never_confirmed')
      .map((signal) => t.trust.fieldSignal[signal.id]),
  ]
  return <p className="text-meta text-ink-500">{parts.join(' · ')}</p>
}

/**
 * An external link that says where it goes. The text is the host, never a contributor's words,
 * and an address a browser should not follow is printed without a link (FR-34, FR-64). Nothing
 * external is embedded (FR-67).
 */
export function ExternalSourceLink({
  url,
  declaredTrust,
  dictionary: t,
}: {
  url: string
  declaredTrust: LinkTrustClass | null
  dictionary: Dictionary
}) {
  const link = classifyLink(url, declaredTrust)
  return (
    <div className="text-meta">
      <p className="break-all text-ink-500">
        {t.trust.goesTo}{' '}
        {link.href === null ? (
          <span className="font-medium text-ink-700">{link.host ?? link.rawUrl}</span>
        ) : (
          <a
            href={link.href}
            rel="nofollow noopener noreferrer external"
            target="_blank"
            title={link.rawUrl}
            className={`font-medium ${LINK}`}
          >
            {link.host}
            <span className="sr-only">. {t.trust.opensExternally}</span>
          </a>
        )}
      </p>
      {link.cautions.map((caution) => (
        <Caution key={caution}>{t.trust.linkCaution[caution]}</Caution>
      ))}
    </div>
  )
}

/** Cautions that the rows of the passport already state as a number or a word. */
const STATED_IN_ROWS: ReadonlySet<RouteCautionId> = new Set([
  'lifecycle_not_established',
  'disputed_information',
  'information_needs_review',
  'no_confirmations',
])

/**
 * What to check before relying on a route: counts and dates, never a score (FR-74). It ends by
 * saying nobody checked it, because a page without warnings reads as approval (invariant 12).
 */
export function RoutePassportPanel({
  trust,
  sources,
  needsHelpHref,
  dictionary: t,
}: {
  trust: RouteTrustInput
  /** Live information per group. The two are counted apart, as they are shown (FR-54). */
  sources: Readonly<Record<FieldGroupId, number>>
  needsHelpHref: string
  dictionary: Dictionary
}) {
  const passport = routePassport(trust)
  const words = t.trust.passport
  const worklist = (count: number) => (
    <a href={needsHelpHref} className={`font-medium ${LINK}`}>
      {count}
      <span className="sr-only">. {words.seeWhich}</span>
    </a>
  )

  const rows: { label: string; value: React.ReactNode }[] = [
    { label: words.standing, value: t.routeLifecycle[passport.lifecycleState] },
  ]
  if (passport.informationCount > 0) {
    rows.push({
      label: words.sources,
      value: [
        words.official(sources.group_official),
        words.community(sources.group_community),
        ...(sources.group_disputed === 0 ? [] : [words.disputedShort(sources.group_disputed)]),
      ].join(', '),
    })
    rows.push({
      label: words.confirmedLabel,
      value: words.confirmedOf(passport.confirmedCount, passport.informationCount),
    })
  }
  if (passport.needsReviewCount > 0) {
    rows.push({ label: words.reviewLabel, value: worklist(passport.needsReviewCount) })
  }
  if (passport.disputedCount > 0) {
    rows.push({ label: words.contestedLabel, value: worklist(passport.disputedCount) })
  }

  return (
    <section aria-labelledby="before-relying" id="route-standing" className="scroll-mt-64">
      <h3 id="before-relying" className="text-body font-semibold text-ink-900">
        {words.readWithCare}
      </h3>
      <dl className="mt-2 divide-y divide-hairline border-y border-hairline">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4 py-2 text-meta">
            <dt className="shrink-0 text-ink-500">{row.label}</dt>
            <dd className="text-right text-ink-900">{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 space-y-1">
        {passport.cautions
          .filter((caution) => !STATED_IN_ROWS.has(caution))
          .map((caution) => (
            <Caution key={caution}>{t.trust.routeCaution[caution]}</Caution>
          ))}
      </div>
      <p className="mt-2 text-meta text-ink-700">{words.noVerificationClaim}</p>

      <Disclosure summary={words.moreDetail} className="mt-1 [&>summary]:min-h-11">
        <RouteActivity trust={trust} dictionary={t} />
      </Disclosure>
    </section>
  )
}

function RouteActivity({ trust, dictionary: t }: { trust: RouteTrustInput; dictionary: Dictionary }) {
  const words = t.trust.passport
  const date = (value: Date | null) => (value === null ? words.never : isoDate(value))
  const counts = [
    trust.contributorCount === 0 ? null : words.contributors(trust.contributorCount),
    trust.followerCount === 0 ? null : words.followers(trust.followerCount),
    trust.recentChangeCount === 0
      ? null
      : words.recentChanges(trust.recentChangeCount, RECENT_ACTIVITY_WINDOW_DAYS),
  ].filter((line): line is string => line !== null)

  return (
    <div className="pb-3 text-meta text-ink-700">
      <p>
        {words.firstPublished} {isoDate(trust.createdAt)}. {words.lastChanged}{' '}
        {date(trust.lastChangedAt)}. {words.lastConfirmed} {date(trust.lastConfirmedAt)}.
      </p>
      {counts.map((line) => (
        <p key={line} className="mt-1">
          {line}
        </p>
      ))}
      {/* Self-reported, and worded so (FR-41, invariant 17). */}
      {trust.selfReportedCompletionCount === 0 ? null : (
        <p className="mt-1">
          {words.selfReportedCompletions(trust.selfReportedCompletionCount)}.{' '}
          {words.selfReportedNote}
        </p>
      )}
    </div>
  )
}

/** ISO dates: unambiguous in every locale. */
function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}
