import Link from 'next/link'

import { Sortable } from '@/components/sortable'
import { STEP_CATEGORIES } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { stageKindName } from '@/i18n/own-names'
import { CategoryIcon, stageStyle, type CategoryStyle, type PlacedNode } from '@/renderer'

export const STAGE_SORTS = ['order', 'time', 'start', 'category'] as const
export type StageSort = (typeof STAGE_SORTS)[number]

/** Unknown timing goes last, and equal rows keep the road's order. */
export function sortStages(nodes: readonly PlacedNode[], sort: StageSort): readonly PlacedNode[] {
  const key = (node: PlacedNode): number => {
    if (sort === 'time') return node.step.typicalDurationDays ?? Number.MAX_SAFE_INTEGER
    if (sort === 'start') return node.step.earliestStartOffsetDays ?? Number.MAX_SAFE_INTEGER
    if (sort === 'category') return STEP_CATEGORIES.indexOf(node.step.category)
    return node.ordinal
  }
  return [...nodes].sort((a, b) => key(a) - key(b) || a.ordinal - b.ordinal)
}

/** The mark a stage card wears on the road, at the same size. The word is always beside it. */
function CategoryTile({ style }: { style: CategoryStyle }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="shrink-0">
      <rect width="24" height="24" rx="7" fill={style.line} />
      <CategoryIcon style={style} cx={12} cy={12} size={15} colour="var(--color-surface)" />
    </svg>
  )
}

/**
 * The same stages as the map, as rows. Numbers and order come from the road's layout, whatever
 * the rows are sorted by, so a stage has one number everywhere. Dragging a row is for comparing
 * two stages and is not saved.
 */
export function StageTable({
  nodes,
  sort,
  sortHrefs,
  stepHrefs,
  selectedStepId,
  officialByStep,
  dictionary: t,
}: {
  nodes: readonly PlacedNode[]
  sort: StageSort
  sortHrefs: Readonly<Record<StageSort, string>>
  stepHrefs: Readonly<Record<string, string>>
  selectedStepId?: string
  officialByStep: ReadonlyMap<string, number>
  dictionary: Dictionary
}) {
  const words = t.route.table
  const sortNames: Record<StageSort, string> = {
    order: words.number,
    category: words.category,
    time: words.time,
    start: words.start,
  }
  const heading = (id: StageSort, className = '') => (
    <th scope="col" aria-sort={sort === id ? 'ascending' : undefined} className={`p-0 ${className}`}>
      <Link
        href={sortHrefs[id]}
        className={`flex min-h-11 items-center gap-1 px-3 whitespace-nowrap transition-colors hover:text-brand-900 ${
          sort === id ? 'font-medium text-ink-900' : 'font-normal text-ink-700'
        }`}
      >
        <span className="underline decoration-hairline underline-offset-4">{sortNames[id]}</span>
        <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true" className={sort === id ? '' : 'opacity-0'}>
          <path d="M5 2v6M2.5 5.5 5 8l2.5-2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </Link>
    </th>
  )

  return (
    <div id="route-table" className="@container min-h-0 min-w-0 flex-1 md:overflow-y-auto">
      {/* A narrow table drops columns, so their sort links move here. */}
      <nav aria-label={words.sortBy} className="flex flex-wrap items-center gap-x-1 px-5 pt-2 text-meta @3xl:hidden">
        <span className="mr-1 text-ink-500">{words.sortBy}</span>
        {STAGE_SORTS.map((id) => (
          <Link
            key={id}
            href={sortHrefs[id]}
            aria-current={sort === id ? 'true' : undefined}
            className={`inline-flex min-h-11 items-center rounded-control px-2 transition-colors hover:text-brand-900 ${
              sort === id ? 'font-medium text-ink-900 underline underline-offset-4' : 'text-ink-700'
            }`}
          >
            {sortNames[id]}
          </Link>
        ))}
      </nav>

      <Sortable className="px-1 pb-8 @3xl:px-4">
        <table className="w-full text-left text-meta">
          <caption className="sr-only">{words.caption}</caption>
          <thead className="sticky top-0 z-10 bg-surface shadow-[0_1px_0_var(--color-hairline)] @max-3xl:sr-only">
            <tr>
              <td className="w-9 p-0" />
              {heading('order', 'w-16')}
              <th scope="col" className="px-3 font-normal text-ink-700">
                {words.stage}
              </th>
              {heading('category', 'hidden @3xl:table-cell')}
              {heading('time', 'hidden @3xl:table-cell')}
              {heading('start', 'hidden @3xl:table-cell')}
              <th scope="col" className="hidden px-3 text-right font-normal whitespace-nowrap text-ink-700 @3xl:table-cell">
                {words.official}
              </th>
            </tr>
          </thead>
          <tbody>
            {sortStages(nodes, sort).map((node) => {
              const { step } = node
              const selected = step.id === selectedStepId
              const category = stageKindName(step, t, t.stepCategoryShort)
              const style = stageStyle(step)
              const start =
                step.earliestStartOffsetDays === null
                  ? words.notRecorded
                  : t.route.startsAfterShort(step.earliestStartOffsetDays)
              const time =
                step.typicalDurationDays === null
                  ? words.notRecorded
                  : t.route.durationShort(step.typicalDurationDays, step.longestDurationDays)
              const official = officialByStep.get(step.id) ?? 0
              return (
                <tr
                  key={step.id}
                  data-sort-row
                  className={`relative border-b border-hairline transition-colors ${
                    selected ? 'bg-brand-50' : 'bg-surface hover:bg-surface-muted'
                  }`}
                >
                  <td className="w-9 p-0">
                    <button
                      type="button"
                      data-sort-handle
                      aria-label={words.move(step.label)}
                      className="vx-script relative z-10 flex h-11 w-9 items-center justify-center rounded-control text-ink-500 hover:text-ink-900"
                    >
                      <svg viewBox="0 0 10 16" width="10" height="16" fill="currentColor" aria-hidden="true">
                        {[3, 8, 13].flatMap((y) => [2.5, 7.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" />))}
                      </svg>
                    </button>
                  </td>
                  {/* The open stage carries the same filled, ringed number as its station. */}
                  <td className="w-10 px-1 @3xl:px-2">
                    <span
                      className={`flex size-7 items-center justify-center rounded-full text-meta tabular-nums ${
                        selected
                          ? 'font-semibold text-surface ring-2 ring-accent'
                          : 'text-ink-700'
                      }`}
                      style={selected ? { backgroundColor: style.ink } : undefined}
                    >
                      {node.ordinal}
                    </span>
                  </td>
                  <th scope="row" className="px-2 py-2.5 font-normal @3xl:px-3">
                    {/* The link covers the row, so the whole row opens the stage. */}
                    <Link
                      href={stepHrefs[step.id]!}
                      aria-current={selected ? 'step' : undefined}
                      className="text-body font-medium text-ink-900 after:absolute after:inset-0 hover:text-brand-900"
                    >
                      {step.label}
                    </Link>
                    <span className="mt-1 flex items-center gap-2 text-ink-500 @3xl:hidden">
                      <CategoryTile style={style} />
                      <span>
                        {category}, {time}, <span className="whitespace-nowrap">{start}</span>
                      </span>
                    </span>
                  </th>
                  <td className="hidden px-3 text-ink-700 @3xl:table-cell">
                    <span className="flex items-center gap-2">
                      <CategoryTile style={style} />
                      {category}
                    </span>
                  </td>
                  <td className="hidden px-3 whitespace-nowrap text-ink-900 @3xl:table-cell">{time}</td>
                  <td className="hidden px-3 whitespace-nowrap text-ink-700 @3xl:table-cell">{start}</td>
                  <td className="hidden px-3 text-right tabular-nums text-ink-700 @3xl:table-cell">
                    {official === 0 ? (
                      <>
                        <span aria-hidden="true" className="text-ink-500">–</span>
                        <span className="sr-only">{words.none}</span>
                      </>
                    ) : (
                      official
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Sortable>
    </div>
  )
}
