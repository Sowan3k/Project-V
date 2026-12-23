/**
 * The line a route is drawn with: a bundle of fine strands, as in a root or a nerve.
 *
 * The strands draw together at every stage and spread between stages, and at a choice the bundle
 * divides. Everything here follows from a list of knots. Nothing knows which route it draws, and
 * nothing is random, so the same route always looks the same.
 */

export type Knot = readonly [x: number, y: number]

export const round = (value: number): number => Math.round(value * 10) / 10

/** How far apart the knots of a curve are. Closer adds weight to the page and no detail. */
const SAMPLE = 26
/**
 * The most knots a line may have. React sends a text of 1,024 characters or more to the browser on
 * its own, and a page that wakes up before it arrives fails to match. So every path stays shorter.
 */
const MOST = 72

/** One curve through every knot. Each corner mirrors the one before it, which `S` says shortly. */
export function curve(knots: readonly Knot[]): string {
  const at = (index: number): Knot => knots[Math.min(knots.length - 1, Math.max(0, index))] ?? [0, 0]
  const put = ([x, y]: Knot) => `${round(x)} ${round(y)}`
  const before = (i: number): Knot => {
    const [[ax, ay], [bx, by], [cx, cy]] = [at(i - 1), at(i), at(i + 1)]
    return [bx - (cx - ax) / 6, by - (cy - ay) / 6]
  }
  const [x0, y0] = at(0)
  const [x1, y1] = at(1)
  const first = `M ${put([x0, y0])} C ${put([x0 + (x1 - x0) / 6, y0 + (y1 - y0) / 6])} ${put(before(1))} ${put([x1, y1])}`
  return [first, ...knots.slice(2).map((knot, i) => `S ${put(before(i + 2))} ${put(knot)}`)].join(' ')
}

/**
 * The same curve in whole steps from knot to knot. A page holds hundreds of fine strands, and
 * this is a third of the length. `S` keeps the line smooth whatever the rounding does.
 */
export function lightCurve(knots: readonly Knot[]): string {
  const at = (index: number): Knot => knots[Math.min(knots.length - 1, Math.max(0, index))] ?? [0, 0]
  let [x, y] = at(0).map(Math.round) as [number, number]
  const parts = [`M${x} ${y}`]
  for (let i = 1; i < knots.length; i += 1) {
    const [[ax, ay], [bx, by], [cx, cy]] = [at(i - 1), at(i), at(i + 1)]
    const step = [bx - (cx - ax) / 6 - x, by - (cy - ay) / 6 - y, bx - x, by - y].map(Math.round)
    parts.push(`${i === 1 ? 's' : ' '}${step.join(' ')}`)
    x += step[2] ?? 0
    y += step[3] ?? 0
  }
  return parts.join('').replace(/ -/g, '-')
}

/** Rises from 0 to 1 and arrives level at both ends. */
const ease = (t: number): number => t * t * (3 - 2 * t)

/**
 * Points from `from` to `to` along the road that sway `sway` to one side and then the other, one
 * side for every `half` of length. It leaves and arrives level, so lengths join without a corner.
 */
export function wander(from: number, to: number, cross: number, sway: number, half: number): Knot[] {
  const long = Math.max(0, to - from)
  const sides = Math.max(1, Math.round(long / half))
  const count = Math.min(MOST, Math.max(2, Math.round(long / SAMPLE), sides * 4))
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    const settle = ease(Math.min(1, Math.min(t, 1 - t) * sides * 2.4))
    return [from + long * t, cross - sway * settle * Math.sin(Math.PI * sides * t)]
  })
}

/** Points from one track to another, level where they start and where they end. */
export function passage(from: number, to: number, c0: number, c1: number): Knot[] {
  const count = Math.max(5, Math.min(10, Math.round(Math.hypot(to - from, c1 - c0) / SAMPLE)))
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    // A cubic with level handles, taken at even steps.
    const u = 1 - t
    const main = 3 * u * u * t * 0.55 + 3 * u * t * t * 0.45 + t * t * t
    return [from + (to - from) * main, c0 + (c1 - c0) * ease(t)]
  })
}

/** Joins lengths that meet, leaving out each repeated knot. */
export function joined(lengths: readonly (readonly Knot[])[]): Knot[] {
  const all: Knot[] = []
  for (const knot of lengths.flat()) {
    const last = all.at(-1)
    if (last === undefined || Math.hypot(knot[0] - last[0], knot[1] - last[1]) > 0.5) all.push(knot)
  }
  return all
}

/** The direction across the line at a knot, one unit long. */
function normal(knots: readonly Knot[], i: number): Knot {
  const [ax, ay] = knots[Math.max(0, i - 1)] ?? [0, 0]
  const [bx, by] = knots[Math.min(knots.length - 1, i + 1)] ?? [0, 0]
  const long = Math.hypot(bx - ax, by - ay) || 1
  return [-(by - ay) / long, (bx - ax) / long]
}

const PHASES = [0.4, 2.5, 4.5, 1.4] as const
/** Fine strands in a whole bundle. A branch carries fewer, because the bundle has divided. */
export const FINE = PHASES.length
export const FINE_ON_ARM = 2

/** The fine strands of one length, each weaving `spread` to either side and closed at both ends. */
export function strands(knots: readonly Knot[], count: number, spread: number, seed: number): readonly string[] {
  const lengths: number[] = [0]
  knots.forEach(([x, y], i) => {
    const last = knots[i - 1]
    if (last !== undefined) lengths.push((lengths[i - 1] ?? 0) + Math.hypot(x - last[0], y - last[1]))
  })
  const total = lengths.at(-1) || 1
  const waves = Math.max(1, Math.round(Math.min(total / 150, knots.length / 6)))
  return PHASES.slice(0, count).map((phase, strand) => {
    const reach = spread * (strand % 2 === 0 ? 1 : 0.72)
    return lightCurve(
      knots.map(([x, y], i): Knot => {
        const t = (lengths[i] ?? 0) / total
        const open = Math.min(1, Math.sin(Math.PI * Math.min(1, t)) * 2)
        const off = open * reach * Math.sin(Math.PI * waves * t * (1.2 + strand * 0.35) + phase + seed * 1.7)
        const [nx, ny] = normal(knots, i)
        return [x + nx * off, y + ny * off]
      }),
    )
  })
}

/** Where the line is, a part `t` of the way along the road. */
export function knotAt(knots: readonly Knot[], t: number): Knot {
  const at = t * (knots.length - 1)
  const i = Math.min(knots.length - 2, Math.floor(at))
  const [ax, ay] = knots[i] ?? [0, 0]
  const [bx, by] = knots[i + 1] ?? [ax, ay]
  return [ax + (bx - ax) * (at - i), ay + (by - ay) * (at - i)]
}

/** The root of the bundle at a station: wide at the number, and as narrow as the line after `long`. */
export function taper(knots: readonly Knot[], long: number, wide: number, narrow: number): string {
  const [x0, y0] = knots[0] ?? [0, 0]
  const [x1, y1] = knots[knots.length - 1] ?? [0, 0]
  const total = Math.hypot(x1 - x0, y1 - y0) || 1
  const parts = 4
  const sides = Array.from({ length: parts + 1 }, (_, i) => {
    const t = i / parts
    const [x, y] = knotAt(knots, Math.min(1, (long * t) / total))
    const across = Math.abs(x1 - x0) >= Math.abs(y1 - y0)
    const half = (narrow + (wide - narrow) * (1 - t) * (1 - t)) / 2
    const side = (sign: number): Knot => (across ? [x, y + half * sign] : [x + half * sign, y])
    return { left: side(-1), right: side(1) }
  })
  const back = sides.map(({ right }) => right).reverse()
  return `${curve(sides.map(({ left }) => left))} L ${curve(back).slice(2)} Z`
}
