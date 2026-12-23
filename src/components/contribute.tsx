import {
  addFieldAction,
  addStepAction,
  challengeFieldAction,
  confirmFieldAction,
  updateFieldAction,
} from '@/app/[locale]/routes/[slug]/actions'
import {
  CheckRow,
  CheckRows,
  CONTROL,
  DISCLOSURE,
  FORM,
  ownWords,
  numberedSteps,
  submitClass,
} from '@/components/form-parts'
import { LengthFields, OwnChoice, StageKindFields } from '@/components/own-choice'
import { Caution } from '@/components/trust'
import { ContributorLink, Disclosure, FormField } from '@/components/ui'
import {
  CHALLENGE_REASONS,
  FIELD_APPLICABILITIES,
  FIELD_CATEGORIES,
  FieldCategory,
  SOURCE_CLASSES,
} from '@/domain/enums'
import type { SourceClass } from '@/domain/enums'
import type { StageFit } from '@/domain/graph/compose'
import { activeGraph } from '@/domain/graph/validate'
import type { FirstFact } from '@/domain/starter-stages'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { LIMITS, MAX_STAGE_DAYS } from '@/lib/contribution-input'
import type { FieldView, RouteDetail, StepView } from '@/server/routes/read'

/**
 * The forms a reader uses to confirm, correct, flag or add information. Each is a plain form
 * inside a disclosure, so it works without JavaScript and never leaves the route.
 */

/** Signed-out readers get one link, not a disabled button. */
export function ContributionInvitation({
  dictionary: t,
  locale,
  next,
}: {
  dictionary: Dictionary
  locale: string
  next: string
}) {
  return (
    <p className="mt-3 text-meta">
      <a
        href={`/${locale}/signin?next=${encodeURIComponent(next)}`}
        className="inline-flex min-h-11 items-center text-brand-700 underline decoration-hairline underline-offset-2 hover:decoration-current lg:min-h-9"
      >
        {t.contribute.signInToContribute}
      </a>
    </p>
  )
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** An empty first option, so nothing is chosen on the contributor's behalf. */
function ChooseOne({ dictionary: t }: { dictionary: Dictionary }) {
  return (
    <option value="" disabled>
      {t.contribute.chooseOne}
    </option>
  )
}

/** Confirm is one button. Correct and flag each open a form. */
export function FieldActions({
  field,
  step,
  route,
  locale,
  dictionary: t,
}: {
  field: FieldView
  step: StepView
  route: RouteDetail
  locale: string
  dictionary: Dictionary
}) {
  const common = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="slug" value={route.slug} />
      <input type="hidden" name="stepId" value={step.id} />
      <input type="hidden" name="fieldId" value={field.id} />
    </>
  )

  return (
    <div className="mt-3 flex flex-wrap items-start gap-x-4 gap-y-1">
      <form action={confirmFieldAction}>
        {common}
        <button type="submit" className={submitClass('secondary')}>
          {t.contribute.confirm}
        </button>
      </form>

      <Disclosure summary={t.contribute.update} className={DISCLOSURE}>
        <CorrectForm field={field} dictionary={t} common={common} />
      </Disclosure>

      <Disclosure summary={t.contribute.challenge} className={DISCLOSURE}>
        <form action={challengeFieldAction} className={FORM}>
          {common}
          <p className="text-meta text-ink-700">{t.contribute.challengeExplainer}</p>

          <FormField label={t.contribute.challengeReason} size="compact">
            <select name="reason" required className={CONTROL} defaultValue="">
              <ChooseOne dictionary={t} />
              {CHALLENGE_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {t.challengeReason[reason]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label={t.contribute.note} size="compact">
            <textarea name="note" rows={2} className={CONTROL} />
          </FormField>

          <button type="submit" className={submitClass()}>
            {t.contribute.raiseChallenge}
          </button>
        </form>
      </Disclosure>
    </div>
  )
}

/** The value now, the value it should be, then where that comes from and why. */
function CorrectForm({
  field,
  dictionary: t,
  common,
}: {
  field: FieldView
  dictionary: Dictionary
  common: React.ReactNode
}) {
  return (
    <form action={updateFieldAction} className={FORM}>
      {common}
      {/* Carried through so two corrections at once are both kept (BR-21). */}
      <input type="hidden" name="basedOnRevisionId" value={field.currentRevisionId ?? ''} />

      <div>
        <p className="text-meta font-medium text-ink-900">{t.contribute.currentTitle}</p>
        <p className="mt-1 text-body text-ink-700">{field.valueText}</p>
      </div>

      {field.category === FieldCategory.other_information ? (
        <FormField label={t.own.information} hint={t.own.informationHint} size="compact">
          <input
            type="text"
            name="ownName"
            maxLength={LIMITS.ownKind}
            defaultValue={field.ownName ?? ''}
            className={CONTROL}
          />
        </FormField>
      ) : null}

      <FormField label={t.contribute.proposedValue} size="compact">
        <textarea
          name="valueText"
          rows={4}
          required
          defaultValue={field.valueText}
          className={CONTROL}
        />
      </FormField>

      <SourceAndScope
        dictionary={t}
        sourceClass={field.sourceClass}
        sourceUrl={field.sourceUrl}
        applicability={field.applicability}
      />

      <FormField label={t.contribute.reason} size="compact">
        <textarea name="reason" rows={2} className={CONTROL} />
      </FormField>

      <button type="submit" className={submitClass()}>
        {t.contribute.saveUpdate}
      </button>
      <p className="-mt-2 text-meta text-ink-500">{t.contribute.updateLive}</p>
    </form>
  )
}

/**
 * Who says so and whom it applies to are separate questions (invariant 11), so they are asked
 * separately. Scope is folded away because leaving it empty is a valid answer.
 */
function SourceAndScope({
  dictionary: t,
  sourceClass,
  sourceUrl,
  applicability = [],
}: {
  dictionary: Dictionary
  sourceClass?: SourceClass
  sourceUrl?: string | null
  applicability?: FieldView['applicability']
}) {
  return (
    <>
      <FormField
        label={t.contribute.sourceClass}
        hint={t.contribute.sourceClassHint}
        size="compact"
      >
        <select name="sourceClass" required defaultValue={sourceClass ?? ''} className={CONTROL}>
          {sourceClass === undefined ? <ChooseOne dictionary={t} /> : null}
          {SOURCE_CLASSES.map((value) => (
            <option key={value} value={value}>
              {t.sourceClass[value]}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label={t.contribute.sourceUrl} size="compact">
        <input
          type="url"
          name="sourceUrl"
          defaultValue={sourceUrl ?? ''}
          className={CONTROL}
          placeholder="https://"
        />
      </FormField>

      <Disclosure
        summary={
          applicability.length === 0
            ? t.contribute.applicability
            : `${t.contribute.applicability} (${applicability.length})`
        }
        className={DISCLOSURE}
      >
        <fieldset className="mt-1 mb-2">
          <legend className="sr-only">{t.contribute.applicability}</legend>
          <CheckRows>
            {FIELD_APPLICABILITIES.map((scope) => (
              <CheckRow
                key={scope}
                name="applicability"
                value={scope}
                defaultChecked={applicability.includes(scope)}
              >
                {t.applicability[scope]}
              </CheckRow>
            ))}
          </CheckRows>
          <p className="mt-1 text-meta text-ink-500">{t.contribute.applicabilityHint}</p>
        </fieldset>
      </Disclosure>
    </>
  )
}

/** Add a piece of information to a stage (FR-15). */
export function AddFieldForm({
  step,
  route,
  locale,
  startOpen = false,
  startKind = null,
  dictionary: t,
}: {
  step: StepView
  route: RouteDetail
  locale: string
  startOpen?: boolean
  /** The kind somebody picked in the guide. They can still change it. */
  startKind?: FirstFact | null
  dictionary: Dictionary
}) {
  return (
    <Disclosure summary={t.contribute.addField} open={startOpen} className={`mt-4 ${DISCLOSURE}`}>
      <form id="add-information" action={addFieldAction} className={`${FORM} scroll-mt-48`}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="slug" value={route.slug} />
        <input type="hidden" name="stepId" value={step.id} />

        <OwnChoice
          key={startKind}
          name="category"
          label={t.contribute.fieldCategory}
          size="compact"
          choices={FIELD_CATEGORIES.map((value) => ({ value, label: t.fieldCategory[value] }))}
          empty={{ label: t.contribute.chooseOne, allowed: false }}
          defaultValue={startKind ?? ''}
          own={{
            value: FieldCategory.other_information,
            name: 'ownName',
            label: t.own.information,
            hint: t.own.informationHint,
          }}
          className={CONTROL}
        />

        {startKind === null ? null : (
          <p className="text-meta text-ink-900">{t.build.kindHelp[startKind]}</p>
        )}
        <FormField label={t.contribute.value} hint={t.contribute.valueHint} size="compact">
          <textarea name="valueText" rows={3} required className={CONTROL} />
        </FormField>

        <SourceAndScope dictionary={t} />

        <button type="submit" className={submitClass()}>
          {t.contribute.addFieldSubmit}
        </button>
      </form>
    </Disclosure>
  )
}

/** Add a stage to the route (FR-14). */
export function AddStepForm({
  route,
  locale,
  dictionary: t,
}: {
  route: RouteDetail
  locale: string
  dictionary: Dictionary
}) {
  const steps = numberedSteps(route.graph)
  const followed = new Set(activeGraph(route.graph).edges.map((edge) => edge.toStepId))
  const places: readonly { fit: StageFit; label: string; steps: typeof steps }[] = [
    { fit: 'everyone', label: t.contribute.placeAfter, steps },
    { fit: 'some', label: t.contribute.placeSome, steps },
    // Another way parts from the stage before, so the first stage cannot have one.
    { fit: 'instead', label: t.contribute.placeInstead, steps: steps.filter((s) => followed.has(s.id)) },
  ]
  return (
    <Disclosure summary={t.contribute.addStep} className={`mt-2 ${DISCLOSURE}`}>
      <form id="edit-add" action={addStepAction} className={`${FORM} scroll-mt-32`}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="slug" value={route.slug} />
        <input type="hidden" name="routeId" value={route.id} />

        <FormField label={t.contribute.stepLabel} size="compact">
          <input type="text" name="label" required className={CONTROL} />
        </FormField>

        <StageKindFields label={t.contribute.stepCategory} category={null} className={CONTROL} words={ownWords(t)} />
        <LengthFields max={MAX_STAGE_DAYS} className={CONTROL} words={t.length} />

        <FormField label={t.contribute.place} size="compact">
          <select name="place" className={CONTROL} defaultValue="">
            <option value="">{t.contribute.placeNone}</option>
            {places.map(({ fit, label, steps }) =>
              steps.length === 0 ? null : (
                <optgroup key={fit} label={label}>
                  {steps.map((step) => (
                    <option key={step.id} value={`${fit}:${step.id}`}>
                      {label}: {step.ordinal}. {step.label}
                    </option>
                  ))}
                </optgroup>
              ),
            )}
          </select>
        </FormField>

        <button type="submit" className={submitClass()}>
          {t.contribute.addStepSubmit}
        </button>
      </form>
    </Disclosure>
  )
}

/** Open challenges stay beside the information they dispute (FR-49, FR-70). */
export function OpenChallenges({
  field,
  locale,
  dictionary: t,
}: {
  field: FieldView
  locale: string
  dictionary: Dictionary
}) {
  if (field.openChallenges.length === 0) return null

  return (
    <ul className="mt-2 space-y-1">
      {field.openChallenges.map((challenge) => (
        <li key={challenge.id}>
          <Caution>
            <span className="font-medium">{t.challengeReason[challenge.reason]}</span>
            {challenge.note === null ? null : <>: “{challenge.note}”</>}
            <span className="text-ink-500">
              {' '}
              · {isoDate(challenge.createdAt)}
              {challenge.authorHandle === null ? null : (
                <>
                  {' · '}
                  <ContributorLink handle={challenge.authorHandle} locale={locale} />
                </>
              )}
            </span>
          </Caution>
        </li>
      ))}
    </ul>
  )
}
