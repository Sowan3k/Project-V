import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import {
  FieldCategory,
  OWN_KIND_ICONS,
  OWN_KIND_TONES,
  RouteMechanism,
  StepCategory,
  StudyLevel,
} from '../../src/domain/enums'
import { expectedFlyWindow } from '../../src/domain/fly-window'
import { stepShape } from '../../src/domain/graph/content'
import type { RouteGraph } from '../../src/domain/graph/types'
import { en } from '../../src/i18n/dictionaries/en'
import { informationName, levelName, mechanismName, stageKindName } from '../../src/i18n/own-names'
import { stageKind, stageLength } from '../../src/lib/stage-input'
import { CATEGORY_STYLE, OWN_ICON, OWN_TONE, stageStyle } from '../../src/renderer'

/** What a contributor says when the lists do not cover it: its words, its look and its length. */

const form = (values: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}
const exam = { name: 'Professional exam', icon: OWN_KIND_ICONS[1], tone: OWN_KIND_TONES[1] }

describe('a stage of the contributor’s own kind', () => {
  it('has a drawing for every icon and every colour, and no two are the same', () => {
    expect(new Set(OWN_KIND_ICONS.map((icon) => OWN_ICON[icon])).size).toBe(OWN_KIND_ICONS.length)
    expect(new Set(OWN_KIND_TONES.map((tone) => OWN_TONE[tone].line)).size).toBe(OWN_KIND_TONES.length)
  })

  it('names every colour token in full, so the stylesheet keeps it', () => {
    const source = readFileSync('src/renderer/primitives.tsx', 'utf8')
    const css = readFileSync('src/app/globals.css', 'utf8')
    for (const tone of OWN_KIND_TONES) {
      for (const value of [OWN_TONE[tone].fill, OWN_TONE[tone].ink, OWN_TONE[tone].line]) {
        expect(source).toContain(value)
        expect(css).toContain(`${value.slice('var('.length, -1)}:`)
      }
    }
  })

  it('is drawn as its contributor chose', () => {
    const style = stageStyle({ category: StepCategory.other_stage, own: exam })
    expect(style.icon).toBe(OWN_ICON[exam.icon])
    expect(style.line).toBe(OWN_TONE[exam.tone].line)
  })

  it('falls back part by part when something was left out', () => {
    const plain = CATEGORY_STYLE[StepCategory.other_stage]
    expect(stageStyle({ category: StepCategory.other_stage })).toEqual(plain)
    expect(
      stageStyle({ category: StepCategory.other_stage, own: { name: null, icon: null, tone: null } }),
    ).toEqual(plain)
  })

  it('never changes one of the six named kinds', () => {
    const category = StepCategory.travel_departure
    expect(stageStyle({ category, own: exam })).toEqual(CATEGORY_STYLE[category])
    expect(stageKind(form({ category, ownName: 'Hidden', ownIcon: exam.icon }))).toEqual({ category })
  })

  it('reads the name, icon and colour from the form, for one row of many', () => {
    const values = { 'category-x': StepCategory.other_stage, 'ownName-x': ' Exam ', 'ownIcon-x': exam.icon, 'ownTone-x': exam.tone }
    expect(stageKind(form(values), '-x').own).toEqual({ ...exam, name: 'Exam' })
    expect(() => stageKind(form({ ...values, 'ownIcon-x': 'nonsense' }), '-x')).toThrow()
    expect(() => stageKind(form({ ...values, 'ownName-x': 'x'.repeat(25) }), '-x')).toThrow()
  })
})

describe('the words for "other"', () => {
  it('uses the contributor’s words where there are some', () => {
    expect(stageKindName({ category: StepCategory.other_stage, own: exam }, en)).toBe(exam.name)
    expect(levelName({ studyLevel: StudyLevel.other, studyLevelName: 'Diploma' }, en)).toBe('Diploma')
    expect(mechanismName({ mechanism: RouteMechanism.other_mechanism, mechanismName: 'Exchange' }, en)).toBe('Exchange')
    expect(informationName({ category: FieldCategory.other_information, ownName: 'Interview' }, en)).toBe('Interview')
  })

  it('keeps the plain word where there are none', () => {
    expect(stageKindName({ category: StepCategory.other_stage }, en)).toBe(en.stepCategory.other_stage)
    expect(levelName({ studyLevel: StudyLevel.other, studyLevelName: null }, en)).toBe(en.studyLevel.other)
    expect(mechanismName({ mechanism: null, mechanismName: null }, en)).toBeNull()
  })
})

describe('a length given as a range', () => {
  const short = en.route.durationShort

  it('says one length, a range in one unit, or a range across two', () => {
    expect(short(7)).toBe('about 7 days')
    expect(short(60, 120)).toBe('2 to 4 months')
    expect(short(14, 90)).toBe('2 weeks to 3 months')
    expect(short(7, 14)).toBe('7 days to 2 weeks')
    expect(short(60, 62)).toBe('about 2 months')
    expect(short(1)).toBe('about 1 day')
  })

  it('takes the shorter first, and refuses the longer alone or the wrong way round', () => {
    expect(stageLength(form({ typicalDurationDays: '30', longestDurationDays: '60' }))).toEqual({
      typicalDurationDays: 30,
      longestDurationDays: 60,
    })
    expect(() => stageLength(form({ typicalDurationDays: '60', longestDurationDays: '30' }))).toThrow()
    expect(() => stageLength(form({ longestDurationDays: '30' }))).toThrow()
  })

  it('widens the fly window to the longest length and leaves its start alone', () => {
    const graph = (longestDurationDays: number | null): RouteGraph => ({
      edges: [],
      steps: [
        {
          ...stepShape(null),
          id: 'a',
          archived: false,
          earliestStartOffsetDays: 0,
          typicalDurationDays: 90,
          longestDurationDays,
        },
      ],
    })
    const from = new Date('2026-01-01T00:00:00Z')
    const one = expectedFlyWindow(graph(null), from)
    const range = expectedFlyWindow(graph(360), from)
    expect(range?.from).toEqual(one?.from)
    const months = (at?: { year: number; month: number }) => (at ? at.year * 12 + at.month : 0)
    expect(months(range?.to)).toBeGreaterThan(months(one?.to))
  })
})
