import Link from 'next/link'

import type { Dictionary } from '@/i18n/dictionaries/en'

/** Three plain steps in one row, under the landing chart. */
export function HowItWorksStrip({
  dictionary: t,
  locale,
}: {
  dictionary: Dictionary
  locale: string
}) {
  return (
    <section
      aria-label={t.nav.howItWorks}
      className="mt-4 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 rounded-panel bg-surface px-4 py-4 shadow-raised sm:px-6"
    >
      <ol className="flex flex-wrap gap-x-10 gap-y-2 text-body text-ink-700">
        {t.landing.steps.map((step, index) => (
          <li key={step} className="flex gap-2">
            <span aria-hidden="true" className="font-semibold text-brand-700 tabular-nums">
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      <Link
        href={`/${locale}/how-it-works`}
        className="text-body font-medium text-brand-700 underline decoration-control underline-offset-4 hover:decoration-current"
      >
        {t.nav.howItWorks}
      </Link>
    </section>
  )
}
