import type { FieldCategory, RouteMechanism, StepCategory, StudyLevel } from '@/domain/enums'
import type { OwnKind } from '@/domain/graph/types'
import type { Dictionary } from './dictionaries/en'

/**
 * The words for a choice. When somebody chose "other" and said what they mean, their own words
 * replace the word "other" wherever the choice is shown.
 */
export function stageKindName(
  step: { readonly category: StepCategory; readonly own?: OwnKind | null },
  t: Dictionary,
  names: Readonly<Record<StepCategory, string>> = t.stepCategory,
): string {
  return step.own?.name ?? names[step.category]
}

export function levelName(
  route: { readonly studyLevel: StudyLevel; readonly studyLevelName: string | null },
  t: Dictionary,
): string {
  return route.studyLevelName ?? t.studyLevel[route.studyLevel]
}

export function mechanismName(
  route: { readonly mechanism: RouteMechanism | null; readonly mechanismName: string | null },
  t: Dictionary,
): string | null {
  return route.mechanism === null ? null : (route.mechanismName ?? t.routeMechanism[route.mechanism])
}

export function informationName(
  field: { readonly category: FieldCategory; readonly ownName: string | null },
  t: Dictionary,
): string {
  return field.ownName ?? t.fieldCategory[field.category]
}
