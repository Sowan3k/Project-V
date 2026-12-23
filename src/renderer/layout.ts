import { StepEdgeKind } from '@/domain/enums'
import { buildTimeline } from '@/domain/graph/order'
import { activeGraph } from '@/domain/graph/validate'
import type { GraphEdge, GraphStep, RouteGraph } from '@/domain/graph/types'

/**
 * The layout pass.
 *
 * One function turns a route graph into geometry, and a density is only numbers. Three
 * drawings come out of it, all with the same stages in the same order (invariant 25):
 *
 *   the ribbon        one thin band, every stage as long as the time it takes
 *   the road, across  for a field: time runs right, parallel work hangs below
 *   the road, down    for a phone: the same road turned to run down the page
 *
 * It is never given a route's id, slug, title or destination, so it cannot treat one route
 * differently from another (invariant 24). Label length does count, because a name has to fit.
 */

export interface Density {
  readonly flow: 'across' | 'down'
  /** The road names its stages. The ribbon does not. */
  readonly showLabels: boolean
  /** Fixed drawing width. The road across has none: it is as long as the route. */
  readonly width?: number
  readonly padding: number
  /** Ribbon only: height of the band. Parallel stages share it. */
  readonly band: number
  /** Road only: shortest stretch a stage may have along the road, before time is added. */
  readonly stretch: number
  /** Road only: length added per month, so a long wait looks long. */
  readonly perMonth: number
  /** Road only: room between two ranks for the road to split and join. */
  readonly bend: number
  /** Road only: lines kept free under each stage for what appears when a reader zooms in. */
  readonly details?: number
  /** Road only: distance between tracks when the road runs down. */
  readonly track: number
}

export const LABEL = { size: 16, line: 21, meta: 13, detail: 17, char: 0.5 } as const
/** A stage's card. `drop` is the gap between the road and the card hanging below it. */
export const CARD = { head: 36, pad: 14, first: 22, foot: 24, end: 14, drop: 24, width: 222 } as const
export const CAPTION = 26
export const DAYS_PER_MONTH = 30.4

export const ROAD: Density = {
  flow: 'across',
  showLabels: true,
  padding: 40,
  band: 0,
  stretch: 212,
  perMonth: 26,
  bend: 88,
  track: 0,
}

export const ROAD_NARROW: Density = {
  flow: 'down',
  showLabels: true,
  width: 344,
  padding: 18,
  band: 0,
  stretch: 0,
  perMonth: 13,
  bend: 26,
  track: 22,
}

export const RIBBON: Density = {
  flow: 'across',
  showLabels: false,
  width: 720,
  padding: 0,
  band: 32,
  stretch: 0,
  perMonth: 0,
  bend: 0,
  track: 0,
}

export const RIBBON_NARROW: Density = { ...RIBBON, width: 344, band: 28 }

/** How a stage relates to the ones beside it. Read from stored edges, never guessed. */
export type Relationship = typeof StepEdgeKind.alternative | 'optional' | 'parallel'

export interface PlacedNode {
  readonly step: GraphStep
  /** Longest path from a start step. Equal rank means structurally concurrent. */
  readonly rank: number
  readonly lane: number
  /** Centre of the stage's box, which holds its station, its stretch of road and its label. */
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  /** 1-based position in canonical order. The only step number in the product. */
  readonly ordinal: number
  readonly relationship?: Relationship
  /** True for the first stage of a group, where the relationship is written once. */
  readonly captioned: boolean
  /** Where the road reaches this stage. */
  readonly station: { readonly x: number; readonly y: number }
  /** Length of road that belongs to this stage. */
  readonly stretch: number
  readonly lines: readonly string[]
  /** The card that names the stage. `open` is its height once a reader zooms in. */
  readonly card: { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly open: number }
}

export interface PlacedEdge {
  readonly edge: GraphEdge
  readonly path: string
  /** Set when the road here belongs to a choice or an optional branch. */
  readonly arm?: typeof StepEdgeKind.alternative | 'optional'
  /** The corners between this road and one that carries on past it, as filled shapes. */
  readonly flare?: string
}

export interface Layout {
  readonly nodes: readonly PlacedNode[]
  readonly edges: readonly PlacedEdge[]
  readonly width: number
  readonly height: number
  /** Step ids in canonical order. Every density must produce the same list. */
  readonly order: readonly string[]
}

const round = (value: number): number => Math.round(value * 10) / 10

/** Longest-path rank. Shared rank is what makes parallel and alternative branches concurrent. */
function ranks(steps: readonly GraphStep[], edges: readonly GraphEdge[]): Map<string, number> {
  const incoming = new Map<string, string[]>(steps.map((s) => [s.id, []]))
  for (const edge of edges) incoming.get(edge.toStepId)?.push(edge.fromStepId)
  const rank = new Map<string, number>()
  const resolving = new Set<string>()
  const resolve = (id: string): number => {
    const known = rank.get(id)
    if (known !== undefined) return known
    // A cycle is a validation error, but the renderer must not hang if it is ever handed one.
    if (resolving.has(id)) return 0
    resolving.add(id)
    const parents = incoming.get(id) ?? []
    const value = parents.length === 0 ? 0 : Math.max(...parents.map(resolve)) + 1
    resolving.delete(id)
    rank.set(id, value)
    return value
  }
  for (const step of steps) resolve(step.id)
  return rank
}

/**
 * Leaves out a connection that says nothing the road does not already say. "2 then 5" is
 * implied once everyone goes from 2 to 3 and from 3 to 5, and drawing it makes a stretch of
 * road with no stage on it. A connection past an optional or alternative stage is kept,
 * because there it is the way through.
 */
function withoutShortcuts(edges: readonly GraphEdge[]): readonly GraphEdge[] {
  const plain = (edge: GraphEdge) => edge.kind === StepEdgeKind.sequential || edge.kind === StepEdgeKind.rejoin
  const from = new Map<string, GraphEdge[]>()
  for (const edge of edges) if (plain(edge)) from.set(edge.fromStepId, [...(from.get(edge.fromStepId) ?? []), edge])
  return edges.filter((shortcut) => {
    if (!plain(shortcut)) return true
    const seen = new Set<string>()
    const queue = (from.get(shortcut.fromStepId) ?? []).filter((edge) => edge.id !== shortcut.id).map((edge) => edge.toStepId)
    for (let at = queue.pop(); at !== undefined; at = queue.pop()) {
      if (at === shortcut.toStepId) return false
      if (seen.has(at)) continue
      seen.add(at)
      queue.push(...(from.get(at) ?? []).map((edge) => edge.toStepId))
    }
    return true
  })
}

interface Structure {
  readonly groups: readonly (readonly GraphStep[])[]
  readonly order: readonly GraphStep[]
  readonly edges: readonly GraphEdge[]
  readonly track: ReadonlyMap<string, number>
  readonly edgeTrack: ReadonlyMap<string, number>
  readonly relationship: ReadonlyMap<string, Relationship>
  readonly arm: ReadonlyMap<string, typeof StepEdgeKind.alternative | 'optional'>
}

/** Everything about a route's shape that no density may disagree on. */
function structure(graph: RouteGraph): Structure {
  const active = activeGraph(graph)
  const rank = ranks(active.steps, active.edges)
  const incoming = new Map<string, GraphEdge[]>(active.steps.map((s) => [s.id, []]))
  for (const edge of active.edges) incoming.get(edge.toStepId)?.push(edge)
  const optional = (step: GraphStep): number =>
    (incoming.get(step.id) ?? []).some((e) => e.kind === StepEdgeKind.optional_branch) ? 1 : 0

  // Rank first. Within a rank: what everybody does before what only some do, then what starts
  // earlier, then id, so the same graph always comes out the same way.
  const order = [...active.steps].sort(
    (a, b) =>
      (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0) ||
      optional(a) - optional(b) ||
      (a.earliestStartOffsetDays ?? 0) - (b.earliestStartOffsetDays ?? 0) ||
      a.id.localeCompare(b.id),
  )
  const place = new Map(order.map((step, index) => [step.id, index]))
  const sorted = [...active.edges].sort(
    (a, b) =>
      (place.get(a.fromStepId) ?? 0) - (place.get(b.fromStepId) ?? 0) ||
      (place.get(a.toStepId) ?? 0) - (place.get(b.toStepId) ?? 0) ||
      a.id.localeCompare(b.id),
  )

  const edges = withoutShortcuts(sorted)
  const groups: GraphStep[][] = []
  for (const step of order) (groups[rank.get(step.id) ?? 0] ??= []).push(step)

  const relationship = new Map<string, Relationship>()
  for (const group of groups) {
    const kinds = (step: GraphStep) => (incoming.get(step.id) ?? []).map((e) => e.kind)
    for (const step of group) {
      if (kinds(step).includes(StepEdgeKind.alternative)) relationship.set(step.id, StepEdgeKind.alternative)
      else if (kinds(step).includes(StepEdgeKind.optional_branch)) relationship.set(step.id, 'optional')
    }
    // Parallel only when every stage nobody may skip follows the same stage directly. Equal
    // rank alone also happens deep inside two alternative paths, and says nothing there.
    if (group.some((step) => relationship.get(step.id) === StepEdgeKind.alternative)) continue
    const everyone = group.filter((step) => !relationship.has(step.id))
    const shared = active.steps.some((parent) =>
      everyone.every((step) => (incoming.get(step.id) ?? []).some((e) => e.fromStepId === parent.id)),
    )
    if (everyone.length > 1 && shared && everyone.every((s) => kinds(s).every((k) => k === StepEdgeKind.sequential))) {
      for (const step of everyone) relationship.set(step.id, 'parallel')
    }
  }

  // A branch keeps its character until it joins the main road again.
  const arm = new Map<string, typeof StepEdgeKind.alternative | 'optional'>()
  const armOf = new Map<string, typeof StepEdgeKind.alternative | 'optional'>()
  for (const step of order) {
    const into = incoming.get(step.id) ?? []
    const styles = into.map((edge) => {
      const own =
        edge.kind === StepEdgeKind.alternative
          ? StepEdgeKind.alternative
          : edge.kind === StepEdgeKind.optional_branch
            ? 'optional'
            : armOf.get(edge.fromStepId)
      if (own !== undefined) arm.set(edge.id, own)
      return own
    })
    if (into.length === 1 && styles[0] !== undefined) armOf.set(step.id, styles[0])
  }

  // Tracks. A branch gets a track of its own until it joins, and the road that carries on
  // stays where it is, so the main road is a straight line and nothing is drawn over anything.
  const track = new Map<string, number>()
  const edgeTrack = new Map<string, number>()
  const busy: (string | null)[] = []
  const free = (): number => {
    const index = busy.indexOf(null)
    return index === -1 ? busy.push(null) - 1 : index
  }
  for (const group of groups) {
    for (const step of group) {
      const own = (incoming.get(step.id) ?? [])
        .map((edge) => edgeTrack.get(edge.id))
        .filter((t): t is number => t !== undefined && busy[t]?.startsWith('edge:') === true)
      const at = own.length > 0 ? Math.min(...own) : free()
      busy[at] = `node:${step.id}`
      track.set(step.id, at)
    }
    for (const step of group) {
      for (const edge of incoming.get(step.id) ?? []) {
        const t = edgeTrack.get(edge.id)
        if (t !== undefined && busy[t] === `edge:${edge.id}`) busy[t] = null
      }
    }
    for (const step of group) {
      const at = track.get(step.id) ?? 0
      edges
        .filter((edge) => edge.fromStepId === step.id)
        .forEach((edge, index) => {
          const t = index === 0 ? at : free()
          busy[t] = `edge:${edge.id}`
          edgeTrack.set(edge.id, t)
        })
      if (busy[at] === `node:${step.id}`) busy[at] = null
    }
  }

  return { groups, order, edges, track, edgeTrack, relationship, arm }
}

const JUNCTION = 'junction:'
const isJunction = (step: GraphStep): boolean => step.id.startsWith(JUNCTION)

/**
 * Where every one of several stages leads to the same several stages, the road would need one
 * length for each pair: three tests and two later choices make six, crossing each other. They
 * share one meeting point instead, a junction with no station and no card.
 *
 * Only where the whole route passes through that point, which is when the stages fill their
 * rank. Every later rank then moves by one together, so the order of the stages cannot change.
 */
function withJunctions({ groups, order, edges }: Structure): RouteGraph {
  const steps: GraphStep[] = [...order]
  let roads: readonly GraphEdge[] = edges
  groups.forEach((group, rank) => {
    const from = group.map((step) => edges.filter((edge) => edge.fromStepId === step.id))
    const targets = [...new Set(from[0]?.map((edge) => edge.toStepId))]
    if (group.length < 2 || targets.length < 2) return
    if (!from.every((out) => out.length === targets.length && targets.every((id) => out.some((e) => e.toStepId === id)))) return
    const kindTo = (id: string): StepEdgeKind | null => {
      const kinds = new Set(from.flat().flatMap((edge) => (edge.toStepId === id ? [edge.kind] : [])))
      if (kinds.size === 1) return [...kinds][0] ?? null
      // A road onward is plain however each stage reaches it. Anything else is not one road.
      return kinds.has(StepEdgeKind.alternative) || kinds.has(StepEdgeKind.optional_branch) ? null : StepEdgeKind.rejoin
    }
    const onward = targets.map((id) => ({ id, kind: kindTo(id) }))
    if (onward.some(({ kind }) => kind === null)) return

    const id = `${JUNCTION}${rank}`
    const replaced = new Set(from.flat().map((edge) => edge.id))
    const link = (fromStepId: string, toStepId: string, kind: StepEdgeKind): GraphEdge => ({
      id: `${id}:${fromStepId}:${toStepId}`,
      fromStepId,
      toStepId,
      kind,
      archived: false,
    })
    steps.push({ ...group[0]!, id, label: '', typicalDurationDays: null, earliestStartOffsetDays: null })
    roads = [
      ...roads.filter((edge) => !replaced.has(edge.id)),
      ...group.map((step) => link(step.id, id, StepEdgeKind.rejoin)),
      ...onward.map((next) => link(id, next.id, next.kind ?? StepEdgeKind.rejoin)),
    ]
  })
  return { steps, edges: roads }
}

/** Breaks a name at words only. It is never cut short: the road makes room for it. */
export function labelLines(value: string, max: number): readonly string[] {
  const lines: string[] = []
  for (const word of value.trim().split(/\s+/)) {
    const last = lines.at(-1)
    if (last !== undefined && last.length + word.length < max) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

export function layout(graph: RouteGraph, density: Density, scaleDays?: number): Layout {
  const shape = structure(graph)
  if (shape.order.length === 0) {
    const size = Math.max(1, density.padding * 2)
    return { nodes: [], edges: [], width: density.width ?? size, height: Math.max(size, density.band), order: [] }
  }
  return density.showLabels ? road(structure(withJunctions(shape)), density) : ribbon(graph, shape, density, scaleDays)
}

/* ── The ribbon ──────────────────────────────────────────────────────────────────────────── */

/** A stage nobody has timed still takes up room. It is drawn hollow, so it claims nothing. */
const UNTIMED_DAYS = 14
/** Narrowest a stage may be drawn. A one-day flight has to stay visible beside a long wait. */
const MIN_STAGE = 4

function ribbon(graph: RouteGraph, shape: Structure, density: Density, scaleDays?: number): Layout {
  const timeline = buildTimeline({
    ...graph,
    steps: graph.steps.map((s) => ({ ...s, typicalDurationDays: Math.max(1, s.typicalDurationDays ?? UNTIMED_DAYS) })),
  })
  const at = new Map(timeline.entries.map((e) => [e.stepId, { from: e.startDay, to: e.endDay }]))
  const total = timeline.totalDays
  const target = density.width ?? 720

  // Days to units, evenly, except that every gap between two events keeps a visible width.
  const marks = [...new Set([0, ...timeline.entries.flatMap((e) => [e.startDay, e.endDay])])].sort((a, b) => a - b)
  const wanted = target * Math.min(1, total / Math.max(total, scaleDays ?? total))
  const gaps = marks.slice(1).map((day, i) => day - (marks[i] ?? 0))
  let small = new Set<number>()
  let rate = wanted / total
  for (;;) {
    const next = new Set(gaps.flatMap((gap, i) => (gap * rate < MIN_STAGE ? [i] : [])))
    if (next.size === small.size) break
    small = next
    const left = gaps.reduce((sum, gap, i) => sum + (small.has(i) ? 0 : gap), 0)
    rate = left === 0 ? 0 : Math.max(0, wanted - small.size * MIN_STAGE) / left
  }
  const x = new Map<number, number>([[0, 0]])
  gaps.forEach((gap, i) => {
    // Whole 64ths add up exactly, so neighbouring stages meet and never overlap by an epsilon.
    const wide = small.has(i) ? MIN_STAGE : Math.round(gap * rate * 64) / 64
    x.set(marks[i + 1] ?? 0, (x.get(marks[i] ?? 0) ?? 0) + wide)
  })

  // Stages that overlap share the height of the band while they do.
  const byStart = [...shape.order].sort((a, b) => (at.get(a.id)?.from ?? 0) - (at.get(b.id)?.from ?? 0))
  const lane = new Map<string, number>()
  const lanes = new Map<string, number>()
  let cluster: GraphStep[] = []
  let ends: number[] = []
  const close = () => {
    for (const step of cluster) lanes.set(step.id, ends.length)
    cluster = []
    ends = []
  }
  for (const step of byStart) {
    const span = at.get(step.id) ?? { from: 0, to: 0 }
    if (span.from >= Math.max(0, ...ends)) close()
    let index = ends.findIndex((end) => end <= span.from)
    if (index === -1) index = ends.push(0) - 1
    ends[index] = span.to
    lane.set(step.id, index)
    cluster.push(step)
  }
  close()

  const rankOf = new Map(shape.groups.flatMap((group, rank) => group.map((step) => [step.id, rank] as const)))
  const nodes = shape.order.map((step, index): PlacedNode => {
    const span = at.get(step.id) ?? { from: 0, to: 0 }
    const left = x.get(span.from) ?? 0
    const width = (x.get(span.to) ?? left) - left
    const height = Math.floor((density.band / (lanes.get(step.id) ?? 1)) * 64) / 64
    const top = height * (lane.get(step.id) ?? 0)
    return {
      step,
      rank: rankOf.get(step.id) ?? 0,
      lane: lane.get(step.id) ?? 0,
      x: left + width / 2,
      y: top + height / 2,
      width,
      height,
      ordinal: index + 1,
      relationship: shape.relationship.get(step.id),
      captioned: false,
      station: { x: left, y: top + height / 2 },
      stretch: width,
      lines: [],
      card: { x: left, y: top, width, height, open: height },
    }
  })
  return {
    nodes,
    edges: [],
    width: Math.max(target, Math.ceil(x.get(total) ?? target)),
    height: density.band,
    order: shape.order.map((s) => s.id),
  }
}

/* ── The road ────────────────────────────────────────────────────────────────────────────── */

/** The road is level this far before a station, clear of its number and its card. */
const CLEAR = 24
/** Radius of a corner, wide enough that the road keeps its width all the way round. */
const TURN = 22

function road(shape: Structure, density: Density): Layout {
  const across = density.flow === 'across'
  const { padding, bend } = density
  const stages = shape.order.filter((step) => !isJunction(step))
  /** Where the rank after each stage starts, when the road runs across. */
  const after = new Map<string, number>()
  const months = (step: GraphStep) => (step.typicalDurationDays ?? 0) / DAYS_PER_MONTH
  const captioned = new Set<string>()
  for (const group of shape.groups) {
    const said = new Set<Relationship>()
    for (const step of group) {
      const relationship = shape.relationship.get(step.id)
      if (relationship === undefined || said.has(relationship)) continue
      said.add(relationship)
      captioned.add(step.id)
    }
  }
  const trackCount = Math.max(0, ...shape.track.values(), ...shape.edgeTrack.values()) + 1

  // `main` runs along the road and `cross` over it; they become x and y at the very end.
  const main = new Map<string, number>()
  const stretch = new Map<string, number>()
  const lines = new Map<string, readonly string[]>()
  const cross: number[] = []
  const extra = density.details === undefined ? 0 : density.details * LABEL.detail + 8
  const cardOf = (step: GraphStep) =>
    CARD.head + CARD.first + ((lines.get(step.id)?.length ?? 1) - 1) * LABEL.line + CARD.foot + CARD.end
  let length = across ? padding : padding + 14
  let width = 0
  let cardAt = 0

  if (across) {
    for (const group of shape.groups) {
      if (group.some(isJunction)) {
        for (const step of group) {
          main.set(step.id, length)
          after.set(step.id, length + bend)
        }
        length += bend
        continue
      }
      for (const step of group) stretch.set(step.id, density.stretch + months(step) * density.perMonth)
      const longest = Math.max(...group.map((step) => stretch.get(step.id) ?? 0))
      const chars = Math.floor((CARD.width - CARD.pad * 2) / (LABEL.size * LABEL.char))
      for (const step of group) {
        main.set(step.id, length)
        lines.set(step.id, labelLines(step.label, chars))
      }
      length += longest + bend
      for (const step of group) after.set(step.id, length)
    }
    let at = padding + CAPTION
    for (let t = 0; t < trackCount; t += 1) {
      cross.push(at)
      const here = stages.filter((step) => shape.track.get(step.id) === t)
      const block = Math.max(0, ...here.map((step) => CARD.drop + cardOf(step) + extra))
      const caption = shape.order.some((s) => shape.track.get(s.id) === t + 1 && captioned.has(s.id))
      at += Math.max(48, block + 30) + (caption ? CAPTION - 8 : 0)
    }
    width = at
  } else {
    // However many branches there are, the names keep at least two thirds of the width.
    width = density.width ?? 344
    const room = width / 3 - padding
    const step = Math.min(density.track, trackCount > 1 ? room / (trackCount - 1) : density.track)
    for (let t = 0; t < trackCount; t += 1) cross.push(padding + t * step)
    cardAt = padding + (trackCount - 1) * step + 20
    const chars = Math.floor((width - cardAt - 4 - CARD.pad * 2) / (LABEL.size * LABEL.char))
    for (const group of shape.groups) {
      if (group.some(isJunction)) {
        for (const step of group) main.set(step.id, length)
        length += bend
        continue
      }
      for (const node of group) {
        if (captioned.has(node.id)) length += CAPTION
        lines.set(node.id, labelLines(node.label, chars))
        main.set(node.id, length)
        const long = cardOf(node) + months(node) * density.perMonth
        stretch.set(node.id, long)
        length += long + 14
      }
      length += group.length > 1 || group.some((s) => shape.relationship.has(s.id)) ? bend : 0
    }
  }
  length += padding

  const point = (m: number, c: number) => (across ? `${round(m)} ${round(c)}` : `${round(c)} ${round(m)}`)
  const crossOf = (track: number) => cross[track] ?? padding
  /** Level, a round corner, straight over, a round corner, level. `at` is where it goes over. */
  const over = (at: number, radius: number, c0: number, c1: number) => {
    const r = Math.min(radius, Math.abs(c1 - c0) / 2)
    const way = Math.sign(c1 - c0) * r
    const k = 0.5523
    return [
      `L ${point(at - r, c0)}`,
      `C ${point(at - r + r * k, c0)} ${point(at, c0 + way - way * k)} ${point(at, c0 + way)}`,
      `L ${point(at, c1 - way)}`,
      `C ${point(at, c1 - way + way * k)} ${point(at + r - r * k, c1)} ${point(at + r, c1)}`,
    ].join(' ')
  }

  const nodes = shape.groups.filter((group) => !group.some(isJunction)).flatMap((group, rank) =>
    group.map((step): PlacedNode => {
      const m = main.get(step.id) ?? 0
      const c = crossOf(shape.track.get(step.id) ?? 0)
      const long = stretch.get(step.id) ?? 0
      const height = cardOf(step)
      const card = across
        ? { x: m - 14, y: c + CARD.drop, width: CARD.width, height, open: height + extra }
        : { x: cardAt, y: m - CARD.head / 2, width: width - cardAt - 4, height, open: height }
      // The box holds the station and the card: everything of this stage a reader can press.
      const box = across
        ? { left: card.x, top: c - 16, width: card.width, height: 16 + CARD.drop + card.open }
        : { left: 4, top: card.y, width: width - 8, height }
      return {
        step,
        rank,
        lane: shape.track.get(step.id) ?? 0,
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
        width: box.width,
        height: box.height,
        ordinal: stages.indexOf(step) + 1,
        relationship: shape.relationship.get(step.id),
        captioned: captioned.has(step.id),
        station: across ? { x: m, y: c } : { x: c, y: m },
        stretch: long,
        lines: lines.get(step.id) ?? [],
        card,
      }
    }),
  )

  const roads = shape.edges.map((edge) => {
    const from = main.get(edge.fromStepId) ?? 0
    const to = main.get(edge.toStepId) ?? 0
    const start = Math.min(to, from + (stretch.get(edge.fromStepId) ?? 0))
    const c0 = crossOf(shape.track.get(edge.fromStepId) ?? 0)
    const c1 = crossOf(shape.track.get(edge.toStepId) ?? 0)
    const via = crossOf(shape.edgeTrack.get(edge.id) ?? 0)
    // Every road that changes track between the same two ranks goes over on the same line, so a
    // split or a join is one trunk with arms and never a bundle of curves crossing each other.
    const clear = across ? CLEAR : 8
    const radius = Math.min(across ? TURN : 12, (to - start) / 2)
    const inside = (at: number) => Math.min(to - radius, Math.max(start + radius, at))
    const last = inside(to - clear - radius)
    const next = after.get(edge.fromStepId)
    const first = next === undefined ? inside(start + clear + radius) : inside(next - clear - radius)
    const turns =
      c0 === c1 && via === c0
        ? []
        : via === c0
          ? [{ at: last, from: c0, to: c1 }]
          : via === c1
            ? [{ at: first, from: c0, to: c1 }]
            : [
                { at: first, from: c0, to: via },
                { at: last, from: via, to: c1 },
              ]
    return { edge, start, to, c0, c1, radius, turns, arm: shape.arm.get(edge.id) }
  })

  /** Whether a main road, other than one turning there itself, runs level through `m`. */
  const level = (m: number, c: number) =>
    roads.some(({ start, to, c0, turns, arm }) => {
      const stops = [start, ...turns.map((turn) => turn.at), to]
      const tracks = [c0, ...turns.map((turn) => turn.to)]
      return arm === undefined && tracks.some((t, i) => t === c && (stops[i] ?? 0) < m && m < (stops[i + 1] ?? 0))
    })

  /** Whether a main road goes over through `c` on the line `at`. */
  const passes = (at: number, c: number) =>
    roads.some(
      ({ turns, arm }) =>
        arm === undefined &&
        turns.some((turn) => turn.at === at && Math.min(turn.from, turn.to) < c && c < Math.max(turn.from, turn.to)),
    )

  const edges = roads.map(({ edge, start, to, c0, c1, radius, turns, arm }): PlacedEdge => {
    const path = [`M ${point(start, c0)}`, ...turns.map((turn) => over(turn.at, radius, turn.from, turn.to)), `L ${point(to, c1)}`].join(' ')
    // Where the road it leaves or joins carries on, the far side of the corner is rounded too.
    const flares = turns.flatMap(({ at, from, to: other }) => {
      const r = Math.min(radius, Math.abs(other - from) / 2)
      const way = Math.sign(other - from) * r
      const flare = (m: number, c: number, side: number) =>
        `M ${point(at, c + side)} Q ${point(at, c)} ${point(m, c)} L ${point(at, c)} Z`
      return arm !== undefined
        ? []
        : [
            ...(level(at + r, from) ? [flare(at + r, from, way)] : []),
            ...(level(at - r, other) ? [flare(at - r, other, -way)] : []),
            ...(passes(at, other + way / 2) ? [flare(at + r, other, way)] : []),
            ...(passes(at, from - way / 2) ? [flare(at - r, from, -way)] : []),
          ]
    })
    return { edge, path, arm, ...(flares.length === 0 ? {} : { flare: flares.join(' ') }) }
  })

  return {
    nodes,
    edges,
    width: Math.ceil(across ? length : width),
    height: Math.ceil(across ? width : length),
    order: stages.map((s) => s.id),
  }
}
