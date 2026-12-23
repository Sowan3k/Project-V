import type { ReactNode } from 'react'

import { LinkButton } from '@/components/ui'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { levelName, mechanismName } from '@/i18n/own-names'
import type { RouteDetail } from '@/server/routes/read'

/**
 * The first stage and a way into it. The order comes from the road's own layout, so this can
 * never name a different first stage than the drawing does (invariant 24).
 */
export function StartHere({
  label,
  duration,
  href,
  dictionary: t,
}: {
  label: string
  duration: string | null
  href: string
  dictionary: Dictionary
}) {
  return (
    <section aria-labelledby="start-here">
      <h3 id="start-here" className="text-body font-semibold text-ink-900">
        {t.route.startHereTitle}
      </h3>
      <p className="mt-1 text-body text-ink-700">
        {label}
        {duration === null ? null : <span className="text-ink-500">, {duration}</span>}
      </p>
      <LinkButton href={href} className="mt-3">
        {t.route.openFirstStage}
      </LinkButton>
    </section>
  )
}

/** What the route covers and whom it is for. A long summary folds to three lines. */
export function RouteAbout({
  route,
  dictionary: t,
}: {
  route: RouteDetail
  dictionary: Dictionary
}) {
  const audience: ReactNode = [
    levelName(route, t),
    mechanismName(route, t),
    route.intake,
  ]
    .filter((part) => part !== null)
    .join(' · ')

  return (
    <section>
      {route.summary === null ? null : route.summary.length <= 180 ? (
        <p className="max-w-prose text-body text-ink-700">{route.summary}</p>
      ) : (
        <details className="group max-w-prose text-body text-ink-700">
          <summary className="cursor-pointer list-none">
            <span className="line-clamp-3 group-open:line-clamp-none">{route.summary}</span>
            <span className="inline-flex min-h-11 items-center text-meta font-medium text-brand-700 underline decoration-hairline underline-offset-2 group-open:hidden lg:min-h-9">
              {t.route.readMore}
            </span>
          </summary>
        </details>
      )}
      <p className="mt-2 text-meta text-ink-900">
        <span className="text-ink-500">{t.route.whoFor}: </span>
        {audience}
      </p>
      {route.flyWindow?.partialTiming === true ? (
        <p className="mt-1 text-meta text-ink-500">{t.flyWindow.partial}</p>
      ) : null}
    </section>
  )
}
