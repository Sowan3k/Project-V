import { JourneyStepStatus } from '@/domain/enums'
import type { RouteGraph } from '@/domain/graph/types'
import { ROAD, layout } from '@/renderer'
import type { JourneyStepView } from '@/server/journeys/read'

export interface JourneyStage {
  readonly id: string
  readonly label: string
  /** The number the road draws on this stage. */
  readonly ordinal: number
  readonly progress: JourneyStepView | null
  readonly status: JourneyStepStatus
}

/** Every stage of the route in the road's own order, with this person's record beside it. */
export function journeyStages(
  graph: RouteGraph,
  progress: readonly JourneyStepView[],
): readonly JourneyStage[] {
  const byStep = new Map(progress.map((row) => [row.stepId, row]))
  return layout(graph, ROAD)
    .nodes.filter((node) => !node.step.archived)
    .map((node) => {
      const row = byStep.get(node.step.id) ?? null
      return {
        id: node.step.id,
        label: node.step.label,
        ordinal: node.ordinal,
        progress: row,
        status: row?.status ?? JourneyStepStatus.not_started,
      }
    })
    .sort((a, b) => a.ordinal - b.ordinal)
}

export function stagesDone(stages: readonly JourneyStage[]): number {
  return stages.filter((stage) => stage.status === JourneyStepStatus.completed).length
}

/** The first stage still waiting. A stage the reader set aside is not offered again. */
export function nextStage(stages: readonly JourneyStage[]): JourneyStage | null {
  return (
    stages.find(
      ({ status }) =>
        status === JourneyStepStatus.not_started || status === JourneyStepStatus.in_progress,
    ) ?? null
  )
}

const DAY = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "12 Mar 2027". */
export function day(date: Date): string {
  return DAY.format(date)
}
