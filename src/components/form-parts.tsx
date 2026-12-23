import type { ReactNode } from 'react'

import { buttonClass, inputClass } from '@/components/ui'
import type { OwnWords } from '@/components/own-choice'
import type { RouteGraph } from '@/domain/graph/types'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { layout, ROAD } from '@/renderer'

/**
 * What every contribution form shares. The forms sit inside a docked panel, so they are one
 * column with a hairline above and no box or shadow of their own.
 */

export const FORM = '@container mt-1 mb-4 grid max-w-2xl gap-4 border-t border-hairline pt-4'

/** 44px on a phone, 36px on a desktop, with a visible hover edge. */
export const CONTROL = inputClass(
  'compact',
  'transition-colors hover:border-ink-700 max-lg:min-h-11',
)

/** A client component cannot be given the whole dictionary, because some of its entries are functions. */
export function ownWords(t: Dictionary): OwnWords {
  return { ...t.own, kinds: t.stepCategory, chooseOne: t.contribute.chooseOne }
}

export function submitClass(tone: 'primary' | 'secondary' | 'caution' = 'primary'): string {
  return buttonClass(tone, {
    size: 'compact',
    className: 'vx-press justify-self-start max-lg:min-h-11 max-lg:px-4',
  })
}

/** For `Disclosure`: a full-size target on a phone, a hover state, a marker that turns, and the whole row when open. */
export const DISCLOSURE =
  'open:w-full [&[open]>summary>svg]:rotate-90 [&>summary]:min-h-11 lg:[&>summary]:min-h-9 [&>summary]:hover:text-ink-900'

/** One box around the answers, so a list of choices reads as one control. */
const ROWS = 'divide-y divide-hairline overflow-hidden rounded-control border border-control'

const ROW =
  'flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2.5 px-3 py-2 text-meta text-ink-900 transition-colors hover:bg-surface-muted has-checked:bg-brand-50 has-checked:font-medium lg:min-h-9'

/** One answer from a short list. The explanation shows for the selected row, or for all. */
export function RadioRows({
  name,
  legend,
  choices,
  explainAll = false,
}: {
  name: string
  legend: ReactNode
  choices: readonly { value: string; title: string; description: string }[]
  /** When the titles alone are not enough to choose between. */
  explainAll?: boolean
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-meta font-medium text-ink-900">{legend}</legend>
      <div className={ROWS}>
        {choices.map((choice) => (
          <label key={choice.value} className={ROW}>
            <input
              type="radio"
              name={name}
              value={choice.value}
              required
              className="peer size-4 shrink-0 accent-brand-700"
            />
            <span className="min-w-0 flex-1">{choice.title}</span>
            <span
              className={`basis-full pl-6.5 font-normal text-ink-700 ${explainAll ? '' : 'hidden peer-checked:block'}`}
            >
              {choice.description}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function CheckRows({ children }: { children: ReactNode }) {
  return <div className={ROWS}>{children}</div>
}

export function CheckRow({
  name,
  value,
  defaultChecked,
  children,
}: {
  name: string
  value: string
  defaultChecked?: boolean
  children: ReactNode
}) {
  return (
    <label className={ROW}>
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="size-4 shrink-0 accent-brand-700"
      />
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  )
}

/** The stages in the order and with the numbers the road draws them. */
export function numberedSteps(
  graph: RouteGraph,
): readonly { id: string; label: string; ordinal: number }[] {
  return layout(graph, ROAD)
    .nodes.map((node) => ({ id: node.step.id, label: node.step.label, ordinal: node.ordinal }))
    .sort((a, b) => a.ordinal - b.ordinal)
}
