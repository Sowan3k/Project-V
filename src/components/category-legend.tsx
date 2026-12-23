import { STEP_CATEGORIES } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { CATEGORY_STYLE } from '@/renderer'

/** The colour key: a swatch, the same icon the drawings carry, and the name of the category. */
export function CategoryLegend({ dictionary: t }: { dictionary: Dictionary }) {
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2">
      {STEP_CATEGORIES.map((category) => {
        const style = CATEGORY_STYLE[category]
        return (
          <li key={category} className="flex items-center gap-2 text-meta text-ink-700">
            <span
              aria-hidden="true"
              className="flex h-5 w-7 shrink-0 items-center justify-center rounded-xs"
              style={{ backgroundColor: style.line }}
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="var(--color-surface)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={style.icon} />
              </svg>
            </span>
            {t.stepCategory[category]}
          </li>
        )
      })}
    </ul>
  )
}
