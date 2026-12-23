import { StepCategory, type OwnKindIcon, type OwnKindTone } from '../enums'
import type { GraphStep } from './types'

/** What a stage revision says about its stage: every column a drawing or a form reads. */
export interface StepContent {
  readonly label: string
  readonly category: StepCategory
  readonly earliestStartOffsetDays: number | null
  readonly typicalDurationDays: number | null
  readonly longestDurationDays: number | null
  readonly ownKindName: string | null
  readonly ownKindIcon: OwnKindIcon | null
  readonly ownKindTone: OwnKindTone | null
}

/** The same columns as a query asks for them, so no read can forget one. */
export const STEP_CONTENT = {
  label: true,
  category: true,
  earliestStartOffsetDays: true,
  typicalDurationDays: true,
  longestDurationDays: true,
  ownKindName: true,
  ownKindIcon: true,
  ownKindTone: true,
} as const satisfies Record<keyof StepContent, true>

export type StepShape = Required<
  Pick<
    GraphStep,
    | 'label'
    | 'category'
    | 'earliestStartOffsetDays'
    | 'typicalDurationDays'
    | 'longestDurationDays'
    | 'own'
  >
>

/** A stage as the drawings and forms take it. A stage without a revision is an empty one. */
export function stepShape(content: StepContent | null | undefined): StepShape {
  return {
    label: content?.label ?? '',
    category: content?.category ?? StepCategory.documents_preparation,
    earliestStartOffsetDays: content?.earliestStartOffsetDays ?? null,
    typicalDurationDays: content?.typicalDurationDays ?? null,
    longestDurationDays: content?.longestDurationDays ?? null,
    own:
      content?.category === StepCategory.other_stage
        ? { name: content.ownKindName, icon: content.ownKindIcon, tone: content.ownKindTone }
        : null,
  }
}
