import type { FlyWindow } from '@/domain/fly-window'
import type { Dictionary } from '@/i18n/dictionaries/en'
import type { RouteVisualStrings } from '@/renderer'

/** Bundles the dictionary into the shape the renderer expects, in one place. */
export function rendererStrings(t: Dictionary): RouteVisualStrings {
  return {
    categories: t.stepCategoryShort,
    added: t.route.stepAdded,
    archived: t.route.stepArchived,
    disrupted: t.route.stepDisrupted,
    changed: t.route.stepChanged,
    previous: t.route.previousRoute,
    selected: t.route.selectedStep,
    openStep: t.route.openStep,
    timingUnknown: t.route.timingUnknown,
    relationships: t.route.routeRelationships,
    progress: t.journeyStepStatus,
    duration: t.route.durationShort,
    startsAfter: t.route.startsAfterShort,
    summary: (n) => `${t.route.roadLabel} — ${t.route.stepCount(n)}`,
  }
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const

function monthLabel(point: { year: number; month: number }): string {
  return `${MONTHS[point.month - 1] ?? ''} ${point.year}`
}

/**
 * The expected fly window, always a range and always called an estimate. There is no variant
 * that shows one date, because one date reads as a promise (invariant 16, BR-18).
 */
export function FlyWindowNote({
  window,
  dictionary: t,
}: {
  window: FlyWindow | null
  dictionary: Dictionary
}) {
  if (window === null) return <>{`${t.flyWindow.label}: ${t.flyWindow.unknown.toLowerCase()}`}</>
  return (
    <span title={t.flyWindow.estimate}>
      {t.flyWindow.inline(monthLabel(window.from), monthLabel(window.to))}
    </span>
  )
}
