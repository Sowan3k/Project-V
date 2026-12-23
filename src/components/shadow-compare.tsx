import type { ReactNode } from 'react'

import { FieldViewport } from '@/components/field-viewport'
import { DISCLOSURE, numberedSteps } from '@/components/form-parts'
import { rendererStrings } from '@/components/route-shared'
import { Disclosure } from '@/components/ui'
import type { ComparisonRow, ShadowComparison, StepChangeMark } from '@/domain/changes'
import type { RouteGraph } from '@/domain/graph/types'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { ROAD, ROAD_NARROW, Road, type RouteAnnotations } from '@/renderer'

/**
 * Two versions of one route (FR-22, FR-77): the stages that changed as rows, then both roads.
 * Each road is the ordinary `Road`, so nothing here draws or knows which route it is.
 */

interface Versions {
  readonly before: RouteGraph
  readonly after: RouteGraph
  readonly comparison: ShadowComparison
}

type Numbers = ReadonlyMap<string, number>

function numbersIn(graph: RouteGraph): Numbers {
  return new Map(numberedSteps(graph).map((step) => [step.id, step.ordinal]))
}

interface Difference {
  readonly key: string
  readonly mark: StepChangeMark
  readonly from: string
  readonly to: string
}

/** Every difference on one stage as "before, after". A retiming can hold two. */
function differences(
  row: ComparisonRow,
  was: Numbers,
  now: Numbers,
  t: Dictionary,
): readonly Difference[] {
  const { before, after } = row
  const place = (numbers: Numbers): string => t.changes.stageAt(numbers.get(row.key) ?? row.ordinal)

  return row.marks.flatMap((mark): readonly Difference[] => {
    switch (mark) {
      case 'step_added':
        return [{ key: mark, mark, from: t.changes.notPresentThen, to: place(now) }]
      case 'step_archived':
        return [{ key: mark, mark, from: place(was), to: t.changes.notPresentNow }]
      case 'step_reordered':
        return [{ key: mark, mark, from: place(was), to: place(now) }]
      case 'step_relabelled':
        return [
          {
            key: mark,
            mark,
            from: before?.label ?? '',
            to: after?.label ?? '',
          },
        ]
      case 'step_retimed': {
        const lasts = (step: ComparisonRow['before']): string =>
          step?.typicalDurationDays == null
            ? t.route.timingUnknown
            : t.route.durationShort(step.typicalDurationDays, step.longestDurationDays)
        const starts = (days: number | null | undefined): string =>
          days == null ? t.changes.startUnknown : t.changes.startsOnDay(days)
        return [
          ...(lasts(before) === lasts(after)
            ? []
            : [
                {
                  key: 'lasts',
                  mark,
                  from: lasts(before),
                  to: lasts(after),
                },
              ]),
          ...(before?.earliestStartOffsetDays === after?.earliestStartOffsetDays
            ? []
            : [
                {
                  key: 'starts',
                  mark,
                  from: starts(before?.earliestStartOffsetDays),
                  to: starts(after?.earliestStartOffsetDays),
                },
              ]),
        ]
      }
    }
  })
}

/** "before to after". The arrow is drawn for the eye and spoken as a word. */
export function BeforeAfter({
  from,
  to,
  dictionary: t,
}: {
  from: ReactNode
  to: ReactNode
  dictionary: Dictionary
}) {
  return (
    <>
      <span className="text-ink-500">{from}</span>
      <span aria-hidden="true" className="mx-2 text-ink-500">
        →
      </span>
      <span className="sr-only"> {t.changes.becomes} </span>
      <span className="text-ink-900">{to}</span>
    </>
  )
}

/** One row per stage that changed, and none for the ones that did not. */
export function ChangedStages({
  before,
  after,
  comparison,
  dictionary: t,
}: Versions & { dictionary: Dictionary }) {
  const was = numbersIn(before)
  const now = numbersIn(after)
  const changed = comparison.rows.filter((row) => row.marks.length > 0)
  if (changed.length === 0) return null

  return (
    <ul className="@container divide-y divide-hairline border-y border-hairline">
      {changed.map((row) => (
        <li key={row.key} className="grid gap-x-8 gap-y-1 py-3 @2xl:grid-cols-2">
          <p className="text-body font-medium text-ink-900">
            {row.after?.label ?? row.before?.label}
          </p>
          <ul className="grid gap-1">
            {differences(row, was, now, t).map((difference) => (
              <li key={difference.key} className="flex gap-4 text-meta">
                <span className="w-20 shrink-0 font-medium text-ink-900">
                  {t.changes.mark[difference.mark]}
                </span>
                <span className="min-w-0">
                  <BeforeAfter from={difference.from} to={difference.to} dictionary={t} />
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}

function UnchangedStages({
  after,
  comparison,
  dictionary: t,
}: Pick<Versions, 'after' | 'comparison'> & { dictionary: Dictionary }) {
  const now = numbersIn(after)
  const same = comparison.rows
    .filter((row) => row.marks.length === 0)
    .sort((a, b) => (now.get(a.key) ?? 0) - (now.get(b.key) ?? 0))
  if (same.length === 0) return null

  return (
    <Disclosure summary={t.changes.stepsUnchanged(same.length)} className={DISCLOSURE}>
      <ul className="mt-2 mb-4 gap-8 text-meta text-ink-700 sm:columns-2 lg:columns-3">
        {same.map((row) => (
          <li key={row.key} className="flex gap-3 py-1">
            <span className="w-5 shrink-0 text-right text-ink-500 tabular-nums">
              {now.get(row.key)}
            </span>
            {row.after?.label}
          </li>
        ))}
      </ul>
    </Disclosure>
  )
}

function idsMarked(comparison: ShadowComparison, ...marks: StepChangeMark[]): string[] {
  return comparison.rows
    .filter((row) => row.marks.some((mark) => marks.includes(mark)))
    .map((row) => row.key)
}

/**
 * Both roads in one field, the earlier one quieter, so one drag moves the two together. A phone
 * has no room for that and gets each road behind its own disclosure.
 */
function BothRoads({
  before,
  after,
  comparison,
  beforeLabel,
  dictionary: t,
}: Versions & { beforeLabel: string; dictionary: Dictionary }) {
  const sides: readonly {
    readonly key: string
    readonly label: string
    readonly graph: RouteGraph
    readonly annotations: RouteAnnotations
    readonly className?: string
  }[] = [
    {
      key: 'before',
      label: beforeLabel,
      graph: before,
      annotations: { archivedStepIds: idsMarked(comparison, 'step_archived') },
      className: 'vx-earlier',
    },
    {
      key: 'after',
      label: t.changes.currentRoute,
      graph: after,
      annotations: {
        addedStepIds: idsMarked(comparison, 'step_added'),
        changedStepIds: idsMarked(comparison, 'step_reordered', 'step_relabelled', 'step_retimed'),
      },
    },
  ].filter((side) => side.graph.steps.length > 0)
  const strings = rendererStrings(t)

  return (
    <>
      <div className="hidden overflow-hidden rounded-panel border border-hairline bg-surface shadow-panel md:block">
        <FieldViewport
          label={t.changes.bothVersions}
          className="max-h-[85dvh]"
          controls={{
            zoomIn: t.field.zoomIn,
            zoomOut: t.field.zoomOut,
            fit: t.field.fit,
          }}
        >
          <div className="min-w-full divide-y divide-hairline">
            {sides.map((side) => (
              <div key={side.key} className="py-4">
                <p className="sticky left-0 w-max px-5 text-meta font-medium text-ink-900">
                  {side.label}
                </p>
                <Road
                  graph={side.graph}
                  density={ROAD}
                  strings={strings}
                  annotations={side.annotations}
                  className={side.className}
                />
              </div>
            ))}
          </div>
        </FieldViewport>
      </div>
      <div className="divide-y divide-hairline border-y border-hairline md:hidden">
        {sides.map((side) => (
          <Disclosure key={side.key} summary={side.label} className={DISCLOSURE}>
            <div className="py-3">
              <Road
                graph={side.graph}
                density={ROAD_NARROW}
                strings={strings}
                annotations={side.annotations}
              />
            </div>
          </Disclosure>
        ))}
      </div>
    </>
  )
}

/** The changed stages, the unchanged ones folded away, then the two roads if the shape moved. */
export function ShadowCompare({
  before,
  after,
  comparison,
  beforeLabel,
  dictionary: t,
}: Versions & { beforeLabel: string; dictionary: Dictionary }) {
  const anyRow = comparison.rows.some((row) => row.marks.length > 0)
  if (!anyRow && !comparison.structureChanged) return null

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <ChangedStages before={before} after={after} comparison={comparison} dictionary={t} />
        <UnchangedStages after={after} comparison={comparison} dictionary={t} />
      </div>
      <BothRoads
        before={before}
        after={after}
        comparison={comparison}
        beforeLabel={beforeLabel}
        dictionary={t}
      />
    </div>
  )
}
