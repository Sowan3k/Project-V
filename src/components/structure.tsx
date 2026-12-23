import type { ReactNode } from 'react'

import {
  connectStepsAction,
  reviseConnectionAction,
  reviseRouteAction,
  reviseStepAction,
  setConnectionArchivedAction,
  setFieldArchivedAction,
  setStepArchivedAction,
} from '@/app/[locale]/routes/[slug]/actions'
import {
  CONTROL,
  DISCLOSURE,
  FORM,
  numberedSteps,
  RadioRows,
  submitClass,
} from '@/components/form-parts'
import { Disclosure, FormField } from '@/components/ui'
import { STEP_CATEGORIES, STEP_EDGE_KINDS } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { ARCHIVE_INTENT, RESTORE_INTENT } from '@/lib/contribution-input'
import type { RouteDetail, RouteStructure, StructureStep } from '@/server/routes/read'

/**
 * Forms that change the shape of a route: its name, its stages and how they connect. FR-14,
 * FR-16, FR-21, FR-57, FR-69. Each is a plain form that works without JavaScript. Removing
 * something archives it, and it can be put back (invariant 4).
 */

/** Every form carries these. The server validates them regardless. */
function FormContext({ locale, slug }: { locale: string; slug: string }) {
  return (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="slug" value={slug} />
    </>
  )
}

/** Why a change is made, kept on the revision. Always optional (FR-50). */
function ReasonField({ dictionary: t }: { dictionary: Dictionary }) {
  return (
    <FormField label={t.structure.reason} size="compact">
      <input type="text" name="reason" className={CONTROL} />
    </FormField>
  )
}

/** FR-16: correct what the route is called. */
export function ReviseRouteForm({
  route,
  structure,
  locale,
  dictionary: t,
}: {
  route: RouteDetail
  structure: RouteStructure
  locale: string
  dictionary: Dictionary
}) {
  return (
    <Disclosure summary={t.structure.reviseRoute} className={DISCLOSURE}>
      <form id="edit-name" action={reviseRouteAction} className={`${FORM} scroll-mt-32`}>
        <FormContext locale={locale} slug={route.slug} />
        <input type="hidden" name="routeId" value={route.id} />
        <input
          type="hidden"
          name="basedOnRevisionId"
          value={structure.routeCurrentRevisionId ?? ''}
        />

        <FormField label={t.structure.routeTitle} size="compact">
          <input
            type="text"
            name="title"
            required
            maxLength={200}
            defaultValue={route.title}
            className={CONTROL}
          />
        </FormField>

        <FormField label={t.structure.routeSummary} size="compact">
          <textarea
            name="summary"
            rows={3}
            maxLength={2000}
            defaultValue={route.summary ?? ''}
            className={CONTROL}
          />
        </FormField>

        <ReasonField dictionary={t} />
        <button type="submit" className={submitClass()}>
          {t.structure.save}
        </button>
      </form>
    </Disclosure>
  )
}

/**
 * FR-16: correct a stage. Timing is asked here because overlapping times are the only way a
 * route says two stages happen together (§20.2, invariant 22), and the hint says so.
 */
export function ReviseStepForm({
  step,
  routeSlug,
  locale,
  dictionary: t,
}: {
  step: StructureStep
  routeSlug: string
  locale: string
  dictionary: Dictionary
}) {
  return (
    <Disclosure summary={t.structure.reviseStep} className={DISCLOSURE}>
      <form action={reviseStepAction} className={FORM}>
        <FormContext locale={locale} slug={routeSlug} />
        <input type="hidden" name="stepId" value={step.id} />
        <input type="hidden" name="basedOnRevisionId" value={step.currentRevisionId ?? ''} />

        <FormField label={t.structure.stepLabel} size="compact">
          <input
            type="text"
            name="label"
            required
            maxLength={120}
            defaultValue={step.label}
            className={CONTROL}
          />
        </FormField>

        <FormField label={t.structure.stepCategory} size="compact">
          <select name="category" defaultValue={step.category} className={CONTROL}>
            {STEP_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {t.stepCategory[category]}
              </option>
            ))}
          </select>
        </FormField>

        <div className="grid gap-4 @md:grid-cols-2 @md:items-end">
          <FormField label={t.structure.earliestStart} size="compact">
            <input
              type="number"
              name="earliestStartOffsetDays"
              min={0}
              max={3650}
              step={1}
              defaultValue={step.earliestStartOffsetDays ?? ''}
              className={CONTROL}
            />
          </FormField>
          <FormField label={t.structure.typicalDuration} size="compact">
            <input
              type="number"
              name="typicalDurationDays"
              min={0}
              max={3650}
              step={1}
              defaultValue={step.typicalDurationDays ?? ''}
              className={CONTROL}
            />
          </FormField>
        </div>
        <p className="-mt-2 text-meta text-ink-500">{t.structure.timingExplainer}</p>

        <ReasonField dictionary={t} />
        <button type="submit" className={submitClass()}>
          {t.structure.save}
        </button>
      </form>
    </Disclosure>
  )
}

/** Archive or restore, always in a form of its own so an edit can never trigger it. */
function ArchiveForm({
  action,
  archived,
  label,
  note,
  dictionary: t,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>
  archived: boolean
  label: string
  note: string
  dictionary: Dictionary
  children: ReactNode
}) {
  return (
    <Disclosure summary={label} className={DISCLOSURE}>
      <form action={action} className={FORM}>
        {children}
        <input type="hidden" name="intent" value={archived ? RESTORE_INTENT : ARCHIVE_INTENT} />
        <p className="text-meta text-ink-700">{note}</p>
        <ReasonField dictionary={t} />
        <button type="submit" className={submitClass('secondary')}>
          {label}
        </button>
      </form>
    </Disclosure>
  )
}

/** FR-21, FR-45: take a stage off the route, or put it back. Followers keep their progress. */
export function StepArchiveControl({
  step,
  routeSlug,
  locale,
  dictionary: t,
}: {
  step: StructureStep
  routeSlug: string
  locale: string
  dictionary: Dictionary
}) {
  return (
    <ArchiveForm
      action={setStepArchivedAction}
      archived={step.archived}
      label={step.archived ? t.structure.restoreStep : t.structure.archiveStep}
      note={step.archived ? t.structure.restoreStepNote : t.structure.archiveStepNote}
      dictionary={t}
    >
      <FormContext locale={locale} slug={routeSlug} />
      <input type="hidden" name="stepId" value={step.id} />
    </ArchiveForm>
  )
}

/** FR-57: join two stages that already exist. */
export function ConnectStepsForm({
  structure,
  routeSlug,
  locale,
  dictionary: t,
}: {
  structure: RouteStructure
  routeSlug: string
  locale: string
  dictionary: Dictionary
}) {
  const live = numberedSteps(structure)
  if (live.length < 2) return null

  const options = (
    <>
      <option value="" disabled>
        {t.contribute.chooseOne}
      </option>
      {live.map((step) => (
        <option key={step.id} value={step.id}>
          {step.ordinal}. {step.label}
        </option>
      ))}
    </>
  )

  return (
    <Disclosure summary={t.structure.connectSteps} className={DISCLOSURE}>
      <form id="edit-connect" action={connectStepsAction} className={`${FORM} scroll-mt-32`}>
        <FormContext locale={locale} slug={routeSlug} />
        <input type="hidden" name="routeId" value={structure.routeId} />

        <FormField label={t.structure.fromStep} size="compact">
          <select name="fromStepId" required defaultValue="" className={CONTROL}>
            {options}
          </select>
        </FormField>
        <FormField label={t.structure.toStep} size="compact">
          <select name="toStepId" required defaultValue="" className={CONTROL}>
            {options}
          </select>
        </FormField>

        <RadioRows
          name="edgeKind"
          legend={t.structure.connectionKind}
          explainAll
          choices={STEP_EDGE_KINDS.map((kind) => ({
            value: kind,
            title: t.stepEdgeKind[kind].label,
            description: t.stepEdgeKind[kind].explainer,
          }))}
        />

        <ReasonField dictionary={t} />
        <button type="submit" className={submitClass()}>
          {t.structure.connect}
        </button>
      </form>
    </Disclosure>
  )
}

/**
 * The connections this route has, in road order. What each kind means is said once at the
 * top. A row opens to change or remove its connection.
 */
export function ConnectionList({
  structure,
  routeSlug,
  locale,
  dictionary: t,
}: {
  structure: RouteStructure
  routeSlug: string
  locale: string
  dictionary: Dictionary
}) {
  if (structure.edges.length === 0) return null

  const ordinals = new Map(numberedSteps(structure).map((step) => [step.id, step.ordinal]))
  const labels = new Map(structure.steps.map((step) => [step.id, step.label]))
  // A stage that is off the road has no number, so its connections sort last.
  const place = (id: string) => ordinals.get(id) ?? Number.MAX_SAFE_INTEGER
  const edges = [...structure.edges].sort(
    (a, b) =>
      Number(a.archived) - Number(b.archived) ||
      place(a.fromStepId) - place(b.fromStepId) ||
      place(a.toStepId) - place(b.toStepId),
  )

  const stage = (id: string) => (
    <>
      {ordinals.has(id) ? (
        <span className="text-ink-500 tabular-nums">{ordinals.get(id)} </span>
      ) : null}
      {labels.get(id) ?? ''}
    </>
  )

  return (
    <Disclosure summary={t.structure.connections} className={DISCLOSURE}>
      <dl className="mt-1 grid gap-1 border-t border-hairline pt-3 pb-3 text-meta text-ink-500">
        {STEP_EDGE_KINDS.map((kind) => (
          <div key={kind}>
            <dt className="inline font-medium text-ink-900">{t.stepEdgeKind[kind].label}: </dt>
            <dd className="inline">{t.stepEdgeKind[kind].explainer}</dd>
          </div>
        ))}
      </dl>

      <ul className="mb-4 divide-y divide-hairline border-y border-hairline">
        {edges.map((edge) => (
          <li key={edge.id}>
            <details className="[&[open]>summary>svg]:rotate-90">
              <summary className="-mx-2 flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control px-2 py-2 text-meta text-ink-900 transition-colors hover:bg-surface-muted">
                <span className="min-w-0 flex-1">
                  {stage(edge.fromStepId)}{' '}
                  <span className="text-ink-500">{t.structure.connectionTo}</span>{' '}
                  {stage(edge.toStepId)}
                </span>
                <span className="shrink-0 text-ink-700">
                  {edge.archived ? t.structure.archivedNote : t.stepEdgeKind[edge.kind].label}
                </span>
                <svg
                  viewBox="0 0 12 12"
                  width="12"
                  height="12"
                  aria-hidden="true"
                  className="shrink-0 text-ink-500 transition-transform"
                >
                  <path
                    d="M4 2.5 L8 6 L4 9.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </summary>

              <div className="grid gap-3 pt-2 pb-4">
                {edge.archived ? null : (
                  <form action={reviseConnectionAction} className="grid gap-4">
                    <FormContext locale={locale} slug={routeSlug} />
                    <input type="hidden" name="edgeId" value={edge.id} />
                    <input
                      type="hidden"
                      name="basedOnRevisionId"
                      value={edge.currentRevisionId ?? ''}
                    />
                    <FormField label={t.structure.connectionKind} size="compact">
                      <select name="edgeKind" defaultValue={edge.kind} className={CONTROL}>
                        {STEP_EDGE_KINDS.map((kind) => (
                          <option key={kind} value={kind}>
                            {t.stepEdgeKind[kind].label}
                          </option>
                        ))}
                      </select>
                    </FormField>
                    <ReasonField dictionary={t} />
                    <button type="submit" className={submitClass()}>
                      {t.structure.save}
                    </button>
                  </form>
                )}

                <form action={setConnectionArchivedAction}>
                  <FormContext locale={locale} slug={routeSlug} />
                  <input type="hidden" name="edgeId" value={edge.id} />
                  <input
                    type="hidden"
                    name="intent"
                    value={edge.archived ? RESTORE_INTENT : ARCHIVE_INTENT}
                  />
                  <button
                    type="submit"
                    className="vx-press min-h-11 text-meta font-medium text-brand-700 underline decoration-hairline underline-offset-2 hover:decoration-current lg:min-h-9"
                  >
                    {edge.archived ? t.structure.restoreConnection : t.structure.removeConnection}
                  </button>
                </form>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </Disclosure>
  )
}

/**
 * What a later addition would complete, such as a stage nothing leads to. It informs and
 * never blocks (§7.3), and shows nothing when there is nothing to complete.
 */
export function IncompleteRoadNotice({
  structure,
  dictionary: t,
}: {
  structure: RouteStructure
  dictionary: Dictionary
}) {
  if (structure.incomplete.length === 0) return null

  const label = (id: string) => structure.steps.find((step) => step.id === id)?.label
  const wording: Record<string, string> = t.structure.unfinished

  const byCode = new Map<string, string[]>()
  for (const violation of structure.incomplete) {
    const named = violation.subjects
      .map(label)
      .filter((name): name is string => name !== undefined)
    byCode.set(violation.code, [...(byCode.get(violation.code) ?? []), ...named])
  }

  return (
    <div className="my-3 rounded-control bg-caution-50 px-3 py-2 text-meta text-ink-700">
      <p className="font-medium text-caution-900">{t.structure.unfinishedTitle}</p>
      <ul className="mt-1 space-y-1">
        {[...byCode].map(([code, names]) => (
          <li key={code}>
            {wording[code] ?? code}
            {names.length === 0 ? '' : `: ${[...new Set(names)].join(', ')}`}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * FR-21, FR-45: take one piece of information off the route, or put it back. For a fact that
 * no longer applies, as opposed to one whose value changed.
 */
export function FieldArchiveControl({
  field,
  stepId,
  routeSlug,
  locale,
  dictionary: t,
}: {
  field: { id: string; archived?: boolean }
  stepId: string
  routeSlug: string
  locale: string
  dictionary: Dictionary
}) {
  const archived = field.archived === true
  return (
    <ArchiveForm
      action={setFieldArchivedAction}
      archived={archived}
      label={archived ? t.structure.restoreField : t.structure.archiveField}
      note={t.structure.archiveFieldNote}
      dictionary={t}
    >
      <FormContext locale={locale} slug={routeSlug} />
      <input type="hidden" name="stepId" value={stepId} />
      <input type="hidden" name="fieldId" value={field.id} />
    </ArchiveForm>
  )
}
