import Link from 'next/link'

import { day } from '@/components/journey/stages'
import { buttonClass } from '@/components/ui'
import type { Dictionary } from '@/i18n/dictionaries/en'

/**
 * Asks somebody who has just finished a stage whether its information still held (FR-42).
 * One line and two buttons: confirm, or open the stage to correct it.
 */
export function StepCompletedPrompt({
  stepLabel,
  stepHref,
  actualDate,
  confirmForm,
  dictionary: t,
}: {
  stepLabel: string
  stepHref: string
  /** The date the follower recorded, if they recorded one. */
  actualDate: Date | null
  /** The confirm form, passed in so the action stays with the page that owns it. */
  confirmForm: React.ReactNode
  dictionary: Dictionary
}) {
  return (
    <section
      aria-label={`${stepLabel}. ${t.contribute.stillAccurate}`}
      className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-hairline pt-3"
    >
      <p className="mr-auto text-meta text-ink-700">
        {actualDate === null
          ? t.contribute.stillAccurate
          : t.contribute.stillAccurateOn(day(actualDate))}
      </p>
      <div className="flex flex-wrap gap-2">
        {confirmForm}
        <Link
          href={stepHref}
          className={buttonClass('secondary', { size: 'compact', className: 'vx-press max-lg:min-h-11' })}
        >
          {t.contribute.somethingChanged}
        </Link>
      </div>
    </section>
  )
}
