import type { ReactNode } from 'react'

import { FieldViewport } from '@/components/field-viewport'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { ResponsiveRoad, Ribbon, type RouteVisualProps } from '@/renderer'

import { rendererStrings } from './route-shared'

/**
 * The route as a field: the ribbon above as an overview, the road below it. Both come from the
 * same graph through the same layout, so they cannot disagree (invariant 25).
 */
export function RouteField({
  graph,
  dictionary: t,
  selectedStepId,
  stepHrefs,
  annotations,
  details,
  empty,
}: {
  graph: RouteVisualProps['graph']
  dictionary: Dictionary
  selectedStepId?: string
  stepHrefs?: Readonly<Record<string, string>>
  annotations?: RouteVisualProps['annotations']
  /** Short facts per stage, drawn only when a reader zooms in. */
  details?: ReadonlyMap<string, readonly string[]>
  /** Shown in place of the drawing while a route has no stages. */
  empty?: ReactNode
}) {
  const strings = rendererStrings(t)
  if (graph.steps.every((step) => step.archived)) {
    return (
      <div id="route-map" className="flex flex-1 items-center justify-center p-8 text-body text-ink-700">
        {empty ?? t.route.noSteps}
      </div>
    )
  }
  const shared = { graph, strings, selectedStepId, stepHrefs, annotations }
  return (
    <div id="route-map" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <FieldViewport
        className="flex-1"
        label={t.field.label}
        controls={{ zoomIn: t.field.zoomIn, zoomOut: t.field.zoomOut, fit: t.field.fit }}
        overview={<Ribbon {...shared} />}
      >
        <ResponsiveRoad {...shared} details={details} />
      </FieldViewport>
    </div>
  )
}
