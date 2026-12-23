import { CONTROL } from '@/components/form-parts'
import { Sortable } from '@/components/sortable'
import { buttonClass, FormField } from '@/components/ui'
import { STEP_CATEGORIES, type StepCategory } from '@/domain/enums'
import { STAGE_FITS } from '@/domain/graph/compose'
import { STARTER_STAGES } from '@/domain/starter-stages'
import type { Dictionary } from '@/i18n/dictionaries/en'

/** Rows ready for stages of the contributor's own. A script shows them one at a time. */
const OWN_ROWS = Array.from({ length: 12 }, (_, index) => `own-${index + 1}`)

/** Common stages to tick, rename and reorder. None is ticked for the contributor. */
export function StagePicker({ dictionary: t }: { dictionary: Dictionary }) {
  return (
    <div className="mt-4">
      <p className="mb-5 max-w-prose text-meta text-ink-700">{t.build.fitExample}</p>
      <Sortable>
        <ul className="vx-stage-rows divide-y divide-hairline border-y border-hairline">
          {STARTER_STAGES.map((stage) => (
            <StageRow
              key={stage.id}
              id={stage.id}
              name={t.build.starter[stage.id]}
              category={stage.category}
              dictionary={t}
            />
          ))}
          {OWN_ROWS.map((id) => (
            <StageRow key={id} id={id} name="" category={null} dictionary={t} />
          ))}
        </ul>
      </Sortable>
      <button
        type="button"
        data-own-add
        className={`vx-script mt-4 ${buttonClass('secondary', { size: 'compact', className: 'max-lg:min-h-11' })}`}
      >
        {t.build.addOwn}
      </button>
      <p className="mt-4 text-meta text-ink-500">{t.build.orderNote}</p>
    </div>
  )
}

function StageRow({
  id,
  name,
  category,
  dictionary: t,
}: {
  id: string
  name: string
  /** Null on a contributor's own row, where the kind has to be chosen. */
  category: StepCategory | null
  dictionary: Dictionary
}) {
  const shown = name === '' ? t.build.ownStage : name
  return (
    <li data-stage data-sort-row hidden={category === null} className="group/stage py-1">
      <input type="hidden" name="stage" value={id} />
      <div className="flex items-center gap-1">
        <button
          type="button"
          data-sort-handle
          aria-label={t.build.moveStage(shown)}
          className="vx-script flex h-11 w-9 shrink-0 items-center justify-center rounded-control text-ink-500 hover:text-ink-900"
        >
          <svg viewBox="0 0 10 16" width="10" height="16" fill="currentColor" aria-hidden="true">
            {[3, 8, 13].flatMap((y) =>
              [2.5, 7.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" />),
            )}
          </svg>
        </button>
        <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 text-body text-ink-900">
          <input
            type="checkbox"
            name={`use-${id}`}
            value="1"
            data-tick
            className="size-5 shrink-0 accent-brand-700"
          />
          <span data-shown-name={shown} className="min-w-0 break-words group-has-[input:checked]/stage:font-medium">
            {shown}
          </span>
        </label>
      </div>
      <div className="hidden pb-1 group-has-[input:checked]/stage:block sm:pl-9">
        <select
          name={`fit-${id}`}
          defaultValue="everyone"
          aria-label={t.build.fitOf(shown)}
          data-fit
          data-first={t.build.startPlain}
          className={`${CONTROL} max-w-80`}
        >
          {STAGE_FITS.map((fit) => (
            <option key={fit} value={fit}>
              {t.build.fit[fit]}
            </option>
          ))}
        </select>
      </div>
      <details className="hidden pb-3 group-has-[input:checked]/stage:block sm:pl-9">
        <summary
          aria-label={t.build.editStage(shown)}
          className="inline-flex min-h-11 cursor-pointer list-none items-center text-meta font-medium text-brand-700 underline decoration-hairline underline-offset-2 lg:min-h-9"
        >
          {t.build.edit}
        </summary>
        <div className="mt-1 grid gap-4 sm:grid-cols-2">
          <FormField label={t.build.stageName} size="compact" className="sm:col-span-2">
            <input
              type="text"
              name={`label-${id}`}
              defaultValue={name}
              maxLength={120}
              data-name
              data-needed
              className={CONTROL}
            />
          </FormField>
          <FormField label={t.build.stageKind} hint={t.build.stageKindHint} size="compact">
            <select name={`category-${id}`} defaultValue={category ?? ''} data-needed className={CONTROL}>
              {category === null ? (
                <option value="" disabled>
                  {t.contribute.chooseOne}
                </option>
              ) : null}
              {STEP_CATEGORIES.map((kind) => (
                <option key={kind} value={kind}>
                  {t.stepCategory[kind]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t.build.days} size="compact">
            <input type="number" name={`days-${id}`} min={0} max={3650} step={1} className={CONTROL} />
          </FormField>
        </div>
      </details>
    </li>
  )
}
