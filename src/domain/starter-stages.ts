import { FieldCategory, StepCategory } from './enums'

/**
 * Common stages offered to somebody who starts a route. Names and kinds only: a length, a cost
 * or a rule would be a claim about a route nobody has written yet. Nothing is chosen for the
 * contributor, and every name, kind and place in the order can be changed.
 */
export const STARTER_STAGES = [
  { id: 'choose', category: StepCategory.admission_university },
  { id: 'papers', category: StepCategory.documents_preparation },
  { id: 'test', category: StepCategory.language_testing },
  { id: 'moi', category: StepCategory.language_testing },
  { id: 'own-test', category: StepCategory.language_testing },
  { id: 'admission-test', category: StepCategory.language_testing },
  { id: 'certificate', category: StepCategory.language_testing },
  { id: 'apply', category: StepCategory.admission_university },
  { id: 'scholarship', category: StepCategory.funding_scholarship },
  { id: 'offer', category: StepCategory.admission_university },
  { id: 'funds', category: StepCategory.funding_scholarship },
  { id: 'visa-papers', category: StepCategory.documents_preparation },
  { id: 'visa', category: StepCategory.immigration_visa },
  { id: 'travel', category: StepCategory.travel_departure },
] as const satisfies readonly { id: string; category: StepCategory }[]

export type StarterStageId = (typeof STARTER_STAGES)[number]['id']

/** The kinds of fact the guide offers first. The form has every kind. */
export const FIRST_FACTS = [
  FieldCategory.requirement,
  FieldCategory.cost,
  FieldCategory.document,
  FieldCategory.deadline,
  FieldCategory.procedure,
  FieldCategory.community_experience,
] as const

export type FirstFact = (typeof FIRST_FACTS)[number]

/** The most stages one form can publish. */
export const MAX_STARTER_STAGES = 30
