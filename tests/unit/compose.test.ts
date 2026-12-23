import { describe, expect, it } from 'vitest'

import { StepCategory, StepEdgeKind } from '../../src/domain/enums'
import { joinStages, opensWithChoice, STAGE_FITS, type StageFit } from '../../src/domain/graph/compose'
import { validateGraph } from '../../src/domain/graph/validate'
import { layout, RIBBON, ROAD, ROAD_NARROW } from '../../src/renderer/layout'

const graphOf = (fits: readonly StageFit[]) => ({
  steps: fits.map((_, i) => ({
    id: `s${String(i).padStart(2, '0')}`,
    label: `Stage ${i}`,
    category: StepCategory.language_testing,
    archived: false,
    earliestStartOffsetDays: null,
    typicalDurationDays: null,
  })),
  edges: joinStages(fits).map((join, i) => ({
    id: `e${i}`,
    fromStepId: `s${String(join.from).padStart(2, '0')}`,
    toStepId: `s${String(join.to).padStart(2, '0')}`,
    kind: join.kind,
    archived: false,
  })),
})
const drawn = (fits: readonly StageFit[]) =>
  joinStages(fits).map(({ from, to, kind }) => `${from} ${kind} ${to}`)

describe('joining a list of stages', () => {
  it('joins stages everyone does in a line', () => {
    expect(drawn(['everyone', 'everyone', 'everyone'])).toEqual(['0 sequential 1', '1 sequential 2'])
  })

  it('IELTS, or an MOI letter, or the university’s own test', () => {
    expect(drawn(['everyone', 'everyone', 'instead', 'instead', 'everyone']).sort()).toEqual([
      '0 alternative 1',
      '0 alternative 2',
      '0 alternative 3',
      '1 rejoin 4',
      '2 rejoin 4',
      '3 rejoin 4',
    ])
  })

  it('a GRE only some need leaves the road open for everyone else', () => {
    expect(drawn(['everyone', 'some', 'everyone']).sort()).toEqual([
      '0 optional_branch 1',
      '0 sequential 2',
      '1 rejoin 2',
    ])
  })

  it('meets at one point where a choice is followed by more choices', () => {
    // Three tests, then two only some need, then the application: nine connections stored.
    const fits: StageFit[] = ['everyone', 'everyone', 'instead', 'instead', 'some', 'some', 'everyone']
    expect(joinStages(fits)).toHaveLength(3 + 6 + 3 + 2)
    const road = layout(graphOf(fits), ROAD_NARROW)
    expect(road.edges).toHaveLength(3 + 3 + 3 + 2)
    expect(Math.max(...road.nodes.map((node) => node.lane))).toBeLessThanOrEqual(2)
    expect(road.nodes.map((node) => node.relationship)).toEqual([
      undefined,
      'alternative',
      'alternative',
      'alternative',
      'optional',
      'optional',
      undefined,
    ])
  })

  it('says when a list opens with a choice, which has nothing to part from', () => {
    expect(opensWithChoice(['some', 'everyone'])).toBe(true)
    expect(opensWithChoice(['everyone', 'instead'])).toBe(true)
    expect(opensWithChoice(['everyone', 'some', 'instead'])).toBe(false)
    expect(opensWithChoice([])).toBe(false)
  })

  it('every list of up to six stages makes a sound road that draws every stage', () => {
    const lists = (length: number): StageFit[][] =>
      length === 0 ? [[]] : lists(length - 1).flatMap((list) => STAGE_FITS.map((fit) => [...list, fit]))
    let checked = 0
    for (const length of [1, 2, 3, 4, 5, 6]) {
      for (const fits of lists(length).filter((list) => !opensWithChoice(list))) {
        const graph = graphOf(fits)
        expect(validateGraph(graph), fits.join()).toEqual([])
        const { order } = layout(graph, RIBBON)
        expect(order, fits.join()).toHaveLength(length)
        for (const density of [ROAD, ROAD_NARROW]) {
          const road = layout(graph, density)
          expect(road.order, fits.join()).toEqual(order)
          expect(road.nodes.map((node) => node.ordinal).sort(), fits.join()).toEqual(order.map((_, i) => i + 1))
          expect(road.edges.flatMap((edge) => edge.line).flat().every(Number.isFinite), fits.join()).toBe(true)
        }
        // What everyone does can never be behind a stage only some need.
        const everyone = new Set(fits.flatMap((fit, i) => (fit === 'everyone' ? [i] : [])))
        expect(
          joinStages(fits).filter(({ kind, to }) => kind === StepEdgeKind.optional_branch && everyone.has(to)),
        ).toEqual([])
        checked++
      }
    }
    expect(checked).toBeGreaterThan(200)
  })
})
