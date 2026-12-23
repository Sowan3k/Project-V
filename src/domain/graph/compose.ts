import { StepEdgeKind } from '@/domain/enums'

/**
 * How a stage sits beside the ones before it, in a contributor's words:
 *
 *   everyone  everybody on the route does it
 *   some      only some programmes or applicants need it, such as a GRE
 *   instead   it replaces the stage above it, such as an MOI letter instead of IELTS
 */
export const STAGE_FITS = ['everyone', 'some', 'instead'] as const
export type StageFit = (typeof STAGE_FITS)[number]

export interface StageJoin {
  readonly from: number
  readonly to: number
  readonly kind: StepEdgeKind
}

/**
 * A choice is drawn as paths that part from a stage and meet again, so a list has to open with
 * one stage that everyone does. True when it does not.
 */
export const opensWithChoice = (fits: readonly StageFit[]): boolean =>
  (fits[0] !== undefined && fits[0] !== 'everyone') || fits[1] === 'instead'

/**
 * Turns a plain list of stages into the connections between them (FR-57).
 *
 * Stages that replace one another part from the same stage and meet at the next. Stages only
 * some need hang beside the road, and the road carries on past them. A stage that replaces one
 * only some need is itself one only some need.
 */
export function joinStages(fits: readonly StageFit[]): readonly StageJoin[] {
  const blocks: { stages: number[]; some: boolean }[] = []
  fits.forEach((fit, index) => {
    const last = blocks.at(-1)
    if (last && (fit === 'instead' || (fit === 'some' && last.some))) last.stages.push(index)
    else blocks.push({ stages: [index], some: fit === 'some' })
  })

  const joins: StageJoin[] = []
  /** Where the road stands, and the side stages still waiting to meet it. */
  let road: readonly number[] = []
  let side: readonly number[] = []
  for (const { stages, some } of blocks) {
    if (some) {
      for (const to of stages)
        for (const from of road) joins.push({ from, to, kind: StepEdgeKind.optional_branch })
      side = stages
      continue
    }
    const meets = road.length > 1 ? StepEdgeKind.rejoin : StepEdgeKind.sequential
    for (const to of stages) {
      const choice = stages.length > 1 ? StepEdgeKind.alternative : null
      for (const from of road) joins.push({ from, to, kind: choice ?? meets })
      for (const from of side) joins.push({ from, to, kind: choice ?? StepEdgeKind.rejoin })
    }
    road = stages
    side = []
  }
  return joins
}
