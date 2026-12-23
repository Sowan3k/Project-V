import {
  AddFieldForm,
  ContributionInvitation,
  FieldActions,
  OpenChallenges,
} from '@/components/contribute'
import { DISCLOSURE } from '@/components/form-parts'
import { QuarantineNotice, ReportAction } from '@/components/safety'
import { FieldArchiveControl } from '@/components/structure'
import { ExternalSourceLink, FieldContext, FieldScope, FieldSignals } from '@/components/trust'
import { Disclosure } from '@/components/ui'
import {
  fieldGroup,
  FIELD_GROUP_ORDER,
  type FieldGroupId,
  type FieldTrustInput,
} from '@/domain/trust'
import type { FirstFact } from '@/domain/starter-stages'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { informationName } from '@/i18n/own-names'
import type { FieldView, RouteDetail, StepView } from '@/server/routes/read'

/**
 * The information inside a stage, in separate labelled groups by who is making the claim, so
 * an official rule and a personal experience never share a list (FR-33, FR-54, invariant 11).
 * Disputed information comes first (invariant 15).
 */
export function StepFields({
  step,
  fields,
  route,
  locale,
  signedIn,
  startOpen = false,
  startKind = null,
  dictionary: t,
  now = new Date(),
}: {
  step: StepView
  fields: readonly FieldView[]
  route: RouteDetail
  locale: string
  signedIn: boolean
  /** Opens the form for new information, for somebody following the guide. */
  startOpen?: boolean
  startKind?: FirstFact | null
  dictionary: Dictionary
  now?: Date
}) {
  const grouped = new Map<FieldGroupId, FieldView[]>()
  for (const field of fields) {
    const group = fieldGroup(field.sourceClass)
    grouped.set(group, [...(grouped.get(group) ?? []), field])
  }

  return (
    <div className="space-y-8">
      {fields.length === 0 ? (
        <p className="text-body text-ink-700">{t.route.noFields}</p>
      ) : null}

      {FIELD_GROUP_ORDER.map((group) => {
        const inGroup = grouped.get(group) ?? []
        if (inGroup.length === 0) return null
        return (
          <section key={group} aria-labelledby={`fields-${group}`}>
            <h3 id={`fields-${group}`} className="text-body font-semibold text-ink-900">
              {t.trust.fieldGroup[group].title}
            </h3>
            <p className="text-meta text-ink-500">{t.trust.fieldGroup[group].note}</p>
            <ul className="mt-2 divide-y divide-hairline border-y border-hairline">
              {inGroup.map((field) => (
                <FieldRow
                  key={field.id}
                  field={field}
                  step={step}
                  route={route}
                  locale={locale}
                  signedIn={signedIn}
                  dictionary={t}
                  now={now}
                />
              ))}
            </ul>
          </section>
        )
      })}

      {signedIn ? (
        <AddFieldForm
          step={step}
          route={route}
          locale={locale}
          startOpen={startOpen}
          startKind={startKind}
          dictionary={t}
        />
      ) : (
        <ContributionInvitation
          dictionary={t}
          locale={locale}
          next={`/${locale}/routes/${route.slug}?step=${step.id}`}
        />
      )}
    </div>
  )
}

/** What it is about, the value, any caution, then the quiet line that says where it is from. */
function FieldRow({
  field,
  step,
  route,
  locale,
  signedIn,
  dictionary: t,
  now,
}: {
  field: FieldView
  step: StepView
  route: RouteDetail
  locale: string
  signedIn: boolean
  dictionary: Dictionary
  now: Date
}) {
  const trust = toFieldTrustInput(field)
  const hasMore = signedIn || field.sourceNote !== null || field.sourceUrl !== null

  return (
    <li
      id={`field-${field.id}`}
      className="-mx-3 scroll-mt-28 rounded-control px-3 py-4 transition-colors target:bg-brand-50 hover:bg-surface-muted focus-within:bg-surface-muted"
    >
      <p className="text-meta font-medium text-ink-700">{informationName(field, t)}</p>
      {/* A withheld value never leaves the server (FR-36). */}
      {field.quarantined ? null : (
        <p data-field-value className="mt-0.5 max-w-prose text-body break-words text-ink-900">
          {field.valueText}
        </p>
      )}
      <FieldScope scopes={field.applicability} originCountry={route.originCountry} dictionary={t} />

      <FieldSignals input={trust} dictionary={t} now={now} />
      <QuarantineNotice field={field} dictionary={t} />
      <OpenChallenges field={field} locale={locale} dictionary={t} />

      <div className="mt-1.5">
        <FieldContext input={trust} dictionary={t} now={now} />
        {field.sourceUrl === null ? (
          fieldGroup(field.sourceClass) === 'group_official' && !field.quarantined ? (
            <p className="text-meta text-ink-500">{t.trust.noSourceLink}</p>
          ) : null
        ) : (
          <ExternalSourceLink
            url={field.sourceUrl}
            declaredTrust={field.linkTrustClass}
            dictionary={t}
          />
        )}
      </div>

      {hasMore ? (
        // `contents` lets the forms' own row and "More" share one line.
        <div className="mt-2 flex flex-wrap items-start gap-x-2 gap-y-1 [&>div]:contents">
          {signedIn ? (
            <FieldActions field={field} step={step} route={route} locale={locale} dictionary={t} />
          ) : null}
          <Disclosure summary={t.route.moreAboutField} className={`open:w-full ${DISCLOSURE}`}>
            <div className="space-y-2 pb-2 text-meta text-ink-700">
              {field.sourceNote === null ? null : <p>{field.sourceNote}</p>}
              {field.sourceUrl === null ? null : (
                <p className="break-all text-ink-500">
                  {t.trust.fullAddress}: {field.sourceUrl}
                </p>
              )}
              {signedIn ? (
                <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
                  <ReportAction
                    field={field}
                    step={step}
                    route={route}
                    locale={locale}
                    dictionary={t}
                  />
                  <FieldArchiveControl
                    field={field}
                    stepId={step.id}
                    routeSlug={route.slug}
                    locale={locale}
                    dictionary={t}
                  />
                </div>
              ) : null}
            </div>
          </Disclosure>
        </div>
      ) : null}
    </li>
  )
}

/**
 * Exactly what the trust rules may see. Written out rather than spread, so a new column on a
 * field, such as a report count, cannot start to influence them unnoticed (invariant 12).
 */
function toFieldTrustInput(field: FieldView): FieldTrustInput {
  return {
    sourceClass: field.sourceClass,
    applicability: field.applicability,
    lastConfirmedAt: field.lastConfirmedAt,
    reviewDueAt: field.reviewDueAt,
    effectiveFrom: field.effectiveFrom,
    expiresAt: field.expiresAt,
    revisionCount: field.revisionCount,
    lastRevisedAt: field.lastRevisedAt,
    hasForkedHistory: field.hasForkedHistory,
    openChallengeCount: field.openChallenges.length,
    quarantined: field.quarantined,
  }
}
