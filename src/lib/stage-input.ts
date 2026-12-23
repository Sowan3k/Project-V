import {
  OWN_KIND_ICONS,
  OWN_KIND_TONES,
  STEP_CATEGORIES,
  StepCategory,
} from '@/domain/enums'
import type { StageInput } from '@/server/revisions/service'
import {
  boundedOptionalText,
  ContributionInputError,
  LIMITS,
  MAX_STAGE_DAYS,
  optionalEnum,
  optionalWholeNumber,
  requiredEnum,
} from './contribution-input'

/**
 * What the stage forms share. The new-route form sends many stages at once, so each of its
 * names ends in `-<row>`; the forms on a route send one stage and no ending.
 */

/** The words for something the lists do not cover. Optional, because a form without a script cannot insist. */
export function ownName(form: FormData, field: string, label: string): string | null {
  return boundedOptionalText(form, field, { max: LIMITS.ownKind, label })
}

export function stageKind(form: FormData, row = ''): Pick<StageInput, 'category' | 'own'> {
  const category = requiredEnum(form, `category${row}`, STEP_CATEGORIES, 'The kind of step')
  if (category !== StepCategory.other_stage) return { category }
  return {
    category,
    own: {
      name: ownName(form, `ownName${row}`, 'The kind of step'),
      icon: optionalEnum(form, `ownIcon${row}`, OWN_KIND_ICONS, 'The icon'),
      tone: optionalEnum(form, `ownTone${row}`, OWN_KIND_TONES, 'The colour'),
    },
  }
}

export function stageLength(
  form: FormData,
  row = '',
): Pick<StageInput, 'typicalDurationDays' | 'longestDurationDays'> {
  const typicalDurationDays = optionalWholeNumber(form, `typicalDurationDays${row}`, {
    max: MAX_STAGE_DAYS,
    label: 'The usual length',
  })
  const longestDurationDays = optionalWholeNumber(form, `longestDurationDays${row}`, {
    max: MAX_STAGE_DAYS,
    label: 'The longest length',
  })
  if (longestDurationDays !== null && (typicalDurationDays === null || longestDurationDays < typicalDurationDays)) {
    throw new ContributionInputError(
      `longestDurationDays${row}`,
      'For a range of days, give the shorter number first and the longer one second.',
    )
  }
  return { typicalDurationDays, longestDurationDays }
}
