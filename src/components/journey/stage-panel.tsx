import Link from 'next/link'

import {
  confirmStepAction,
  saveStepProgressAction,
} from '@/app/[locale]/routes/[slug]/journey/actions'
import { StepCompletedPrompt } from '@/components/step-completed-prompt'
import { FormField, buttonClass, inputClass } from '@/components/ui'
import { PanelHead } from '@/components/workspace'
import { JOURNEY_STEP_STATUSES, JourneyStepStatus } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import type { JourneyView } from '@/server/journeys/read'

import type { JourneyStage } from './stages'
import { Tasks } from './tasks'

const isoDay = (date: Date | null | undefined): string => date?.toISOString().slice(0, 10) ?? ''

/** One stage of a private journey, open: where it stands, when, a note, and its tasks. */
export function StagePanel({
  stage,
  stages,
  journey,
  locale,
  slug,
  dictionary: t,
}: {
  stage: JourneyStage
  stages: readonly JourneyStage[]
  journey: JourneyView
  locale: string
  slug: string
  dictionary: Dictionary
}) {
  const base = `/${locale}/routes/${slug}/journey`
  const publicHref = `/${locale}/routes/${slug}?step=${encodeURIComponent(stage.id)}`
  const at = stages.indexOf(stage)

  return (
    <>
      <PanelHead
        title={stage.label}
        meta={`${t.journey.stageOf(stage.ordinal, stages.length)} · ${t.journey.privateBadge}`}
        closeHref={base}
        closeLabel={t.journey.closeStage}
      />
      <div className="grid gap-x-10 gap-y-5 px-5 pt-1 pb-8 @3xl:grid-cols-2 @3xl:items-start">
        <nav
          className="-mb-3 flex justify-between gap-4 @3xl:col-span-2"
          aria-label={t.journey.stagesTitle}
        >
          <Neighbour stage={stages[at - 1]} base={base} label={t.journey.previousStage} back />
          <Neighbour stage={stages[at + 1]} base={base} label={t.journey.nextStage} />
        </nav>

        <div className="grid gap-5">
          <form
            // A new stage must not inherit what was typed into the last one.
            key={stage.id}
            action={saveStepProgressAction}
            className="group/stage grid gap-5"
          >
            <input type="hidden" name="journeyId" value={journey.id} />
            <input type="hidden" name="stepId" value={stage.id} />
            <input type="hidden" name="slug" value={slug} />

            <StatusChoice value={stage.status} dictionary={t} />

            <div className="grid gap-5 @md:grid-cols-2">
              <FormField label={t.journey.targetDate}>
                <input
                  type="date"
                  name="targetDate"
                  defaultValue={isoDay(stage.progress?.targetDate)}
                  className={inputClass()}
                />
              </FormField>
              {/* Hidden, not removed, for other statuses: a date already saved is sent back. */}
              <FormField
                label={t.journey.actualDate}
                className="supports-[selector(:has(a))]:hidden group-has-[[value=completed]:checked]/stage:block!"
              >
                <input
                  type="date"
                  name="actualDate"
                  defaultValue={isoDay(stage.progress?.actualDate)}
                  className={inputClass()}
                />
              </FormField>
            </div>

            <FormField label={t.journey.privateNote}>
              <textarea
                name="privateNote"
                rows={3}
                defaultValue={stage.progress?.privateNote ?? ''}
                className={inputClass('default', 'field-sizing-content')}
              />
            </FormField>

            <button
              type="submit"
              className={buttonClass('primary', {
                className: 'vx-press justify-self-start @max-md:justify-self-stretch',
              })}
            >
              {t.journey.save}
            </button>
          </form>

          {/* FR-42: asked once the stage is done, when it is freshest in somebody's mind. */}
          {stage.status === JourneyStepStatus.completed ? (
            <StepCompletedPrompt
              stepLabel={stage.label}
              stepHref={publicHref}
              actualDate={stage.progress?.actualDate ?? null}
              dictionary={t}
              confirmForm={
                <form action={confirmStepAction}>
                  <input type="hidden" name="stepId" value={stage.id} />
                  <input type="hidden" name="slug" value={slug} />
                  <button
                    type="submit"
                    className={buttonClass('secondary', {
                      size: 'compact',
                      className: 'vx-press max-lg:min-h-11',
                    })}
                  >
                    {t.contribute.yesAccurate}
                  </button>
                </form>
              }
            />
          ) : null}
        </div>

        <div className="grid gap-5 max-@3xl:border-t max-@3xl:border-hairline max-@3xl:pt-5">
          <Tasks
            tasks={journey.tasks.filter((task) => task.stepId === stage.id)}
            journeyId={journey.id}
            stepId={stage.id}
            slug={slug}
            dictionary={t}
          />
          <Link
            href={publicHref}
            className="inline-flex min-h-11 items-center gap-2 justify-self-start text-body font-medium text-brand-700 hover:underline"
          >
            {t.journey.stageNeeds}
            <Arrow />
          </Link>
        </div>
      </div>
    </>
  )
}

/** Five answers, one choice. Plain radio buttons underneath, so it works without a script. */
function StatusChoice({
  value,
  dictionary: t,
}: {
  value: JourneyStepStatus
  dictionary: Dictionary
}) {
  return (
    <fieldset>
      <legend className="text-body font-medium text-ink-900">{t.journey.status}</legend>
      <div className="mt-1 grid grid-cols-6 gap-1 rounded-control border border-control bg-surface-muted p-1">
        {JOURNEY_STEP_STATUSES.map((status, index) => (
          <label
            key={status}
            // The track's corner less its padding, so the two curves stay parallel.
            style={{ borderRadius: 'calc(var(--radius-control) - 0.25rem)' }}
            className={`vx-press relative flex min-h-11 cursor-pointer items-center justify-center px-1 py-1 text-center text-meta text-ink-700 hover:bg-surface hover:text-ink-900 has-checked:bg-brand-700 has-checked:font-medium has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700 ${index < 3 ? 'col-span-2' : 'col-span-3'}`}
          >
            <input
              type="radio"
              name="status"
              value={status}
              defaultChecked={status === value}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            {t.journeyStepStatus[status]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Neighbour({
  stage,
  base,
  label,
  back = false,
}: {
  stage: JourneyStage | undefined
  base: string
  label: string
  back?: boolean
}) {
  if (stage === undefined) return <span />
  return (
    <Link
      href={`${base}?step=${encodeURIComponent(stage.id)}`}
      title={stage.label}
      className="inline-flex min-h-11 items-center gap-2 text-meta font-medium text-brand-700 hover:underline"
    >
      {back ? <Arrow back /> : null}
      {label}
      {back ? null : <Arrow />}
    </Link>
  )
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className={back ? 'rotate-180' : undefined}
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  )
}
