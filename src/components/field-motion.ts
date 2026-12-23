import { curve, taper, type Knot } from '@/renderer/strands'

/**
 * How a road moves. The server draws it at rest, and this only ever moves it away from there: the
 * strands stretch and spring back, and a card hangs from its number and swings. When everything
 * has settled the drawing is exactly the one the server sent, and nothing runs.
 *
 * Every length is a string of knots held at the stages. A knot is pulled towards its neighbours
 * (tension), towards its own place (the set of the strand), and is slowed by the air.
 */
const TENSION = 1100
const SET = 95
const AIR = 4.5
/** The furthest a strand may leave its place, so it never reaches a name. */
const REACH = 20
/** How near a pointer has to pass to catch a strand. */
const TOUCH = 34
/** A card is a pendulum: gravity over its length, and what slows it. */
const FALL = 110
const DRAG = 4.5
/** Degrees. More would make a name hard to read while it moves. */
const SWING = 2.6
const STEP = 1 / 120

interface Joint {
  readonly at: Knot
  readonly held: boolean
  x: number
  y: number
  vx: number
  vy: number
}

interface Length {
  readonly group: SVGGElement
  readonly shape: SVGPathElement
  readonly rest: string
  readonly joints: readonly Joint[]
  readonly fine: readonly { readonly path: SVGPathElement; readonly rest: string; readonly knots: readonly Knot[] }[]
  readonly root: { readonly path: SVGPathElement; readonly rest: string; readonly sizes: readonly number[] } | null
  readonly hairs: readonly { readonly parts: readonly Element[]; readonly along: number; readonly at: Knot }[]
  readonly from: number
  readonly to: number
  readonly top: number
  readonly bottom: number
  moved: boolean
}

interface Hanging {
  readonly card: SVGGElement
  readonly x: number
  readonly width: number
  angle: number
  speed: number
}

interface Drawing {
  readonly svg: SVGSVGElement
  readonly across: boolean
  readonly lengths: readonly Length[]
  readonly cards: readonly Hanging[]
}

/** Reads back the knots of a path the renderer wrote: a start, then four numbers for each knot. */
function knotsOf(d: string): Knot[] {
  const [x0 = 0, y0 = 0, ...rest] = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
  const knots: [number, number][] = [[x0, y0]]
  for (let i = 0; i + 3 < rest.length; i += 4) {
    const [x, y] = knots[knots.length - 1] ?? [0, 0]
    knots.push([x + (rest[i + 2] ?? 0), y + (rest[i + 3] ?? 0)])
  }
  return knots
}

const numbers = (text: string | undefined): number[] => (text ?? '').split(' ').map(Number)

function read(svg: SVGSVGElement): Drawing {
  const across = svg.viewBox.baseVal.width > svg.viewBox.baseVal.height
  const stations = [...svg.querySelectorAll<SVGCircleElement>('.route-station-rim')].map(
    (rim): Knot => [rim.cx.baseVal.value, rim.cy.baseVal.value],
  )
  // Lengths that meet share the joint, so a pull on one travels into the next.
  const shared = new Map<string, Joint>()
  const jointAt = (at: Knot, end: boolean): Joint => {
    const held = end && stations.some(([x, y]) => Math.hypot(x - at[0], y - at[1]) < 3)
    const key = `${Math.round(at[0] / 2)},${Math.round(at[1] / 2)}`
    const found = end && !held ? shared.get(key) : undefined
    if (found !== undefined) return found
    const joint = { at, held, x: 0, y: 0, vx: 0, vy: 0 }
    if (end && !held) shared.set(key, joint)
    return joint
  }
  const lengths = [...svg.querySelectorAll<SVGGElement>('[data-length]')].flatMap((group): Length[] => {
    const shape = document.getElementById(group.dataset.length ?? '')
    if (!(shape instanceof SVGPathElement)) return []
    const rest = shape.getAttribute('d') ?? ''
    const line = knotsOf(rest)
    const xs = line.map(([x]) => x)
    const ys = line.map(([, y]) => y)
    const root = group.querySelector<SVGPathElement>('[data-root]')
    const hairs = [...group.querySelectorAll('[data-hairs] > path')]
    const tips = [...group.querySelectorAll('circle')]
    return [
      {
        group,
        shape,
        rest,
        joints: line.map((at, i) => jointAt(at, i === 0 || i === line.length - 1)),
        fine: [...group.querySelectorAll<SVGPathElement>('[data-fine] > path')].map((path) => {
          const d = path.getAttribute('d') ?? ''
          return { path, rest: d, knots: knotsOf(d) }
        }),
        root: root === null ? null : { path: root, rest: root.getAttribute('d') ?? '', sizes: numbers(root.dataset.root) },
        hairs: hairs.map((hair, i) => {
          const [x = 0, y = 0] = (hair.getAttribute('d')?.match(/-?\d+/g) ?? []).map(Number)
          const near = line.reduce((best, knot, k) => {
            const [bx, by] = line[best] ?? knot
            return Math.hypot(knot[0] - x, knot[1] - y) < Math.hypot(bx - x, by - y) ? k : best
          }, 0)
          return { parts: [hair, tips[i]].filter((part) => part !== undefined), along: near, at: [x, y] }
        }),
        from: Math.min(...xs),
        to: Math.max(...xs),
        top: Math.min(...ys),
        bottom: Math.max(...ys),
        moved: false,
      },
    ]
  })
  // Only a card under its number hangs. On a phone it stands beside the road.
  const cards = !across
    ? []
    : [...svg.querySelectorAll<SVGGElement>('[data-step-id]')].flatMap((stage): Hanging[] => {
        const card = stage.querySelector<SVGGElement>('.route-stage-card')
        const rim = stage.querySelector<SVGCircleElement>('.route-station-rim')
        if (card === null || rim === null) return []
        const [x, y] = [rim.cx.baseVal.value, rim.cy.baseVal.value]
        card.style.transformOrigin = `${x}px ${y}px`
        return [{ card, x, width: 240, angle: 0, speed: 0 }]
      })
  return { svg, across, lengths, cards }
}

const limit = (value: number, most: number) => Math.min(most, Math.max(-most, value))

export interface FieldMotion {
  /** The field moved under the reader. */
  readonly carried: () => void
  /** Pushes the road down where a stage was pressed, as a weight would. */
  readonly pressed: (stage: Element) => void
  readonly stop: () => void
}

export function fieldMotion(view: HTMLElement, content: HTMLElement): FieldMotion {
  const listeners = new AbortController()
  const on = { signal: listeners.signal, passive: true } as const
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  let drawing: Drawing | null = null
  let frame = 0
  let before = 0
  let left = 0
  let slow = 0
  let still = 0
  let pause = 2000
  let place: { x: number; y: number; vx: number; vy: number; at: number; wide: number } | null = null

  const shown = () =>
    [...content.querySelectorAll<SVGSVGElement>('svg[data-route-visual="road"]')].find(
      (svg) => svg.getClientRects().length > 0,
    )
  /** The drawing on the page now, or nothing when the road should keep still. */
  const road = (): Drawing | null => {
    if (calm.matches || performance.now() < still || view.dataset.level === 'far') return null
    const svg = shown()
    if (svg === undefined) return null
    const first = drawing?.lengths[0]
    if (drawing?.svg !== svg || (first !== undefined && !first.shape.isConnected)) drawing = read(svg)
    return drawing
  }

  /** The part of the drawing on screen, in its own units. */
  const windowOf = ({ svg }: Drawing) => {
    const box = svg.getBoundingClientRect()
    const scale = box.width / svg.viewBox.baseVal.width || 1
    const area = view.getBoundingClientRect()
    return {
      scale,
      box,
      from: (Math.max(0, area.left) - box.left) / scale - 40,
      to: (Math.min(window.innerWidth, area.right) - box.left) / scale + 40,
      top: (Math.max(0, area.top) - box.top) / scale - 40,
      bottom: (Math.min(window.innerHeight, area.bottom) - box.top) / scale + 40,
    }
  }
  const near = (length: Length, seen: ReturnType<typeof windowOf>) =>
    length.to > seen.from && length.from < seen.to && length.bottom > seen.top && length.top < seen.bottom

  const put = (length: Length) => {
    const { joints, fine, root, hairs } = length
    const last = joints.length - 1
    const moved = joints.map(({ at, x, y }): Knot => [at[0] + x, at[1] + y])
    length.shape.setAttribute('d', curve(moved))
    fine.forEach(({ path, knots }, strand) => {
      // The fine ones are looser, so the bundle opens as it swings and closes as it settles.
      const loose = strand % 2 === 0 ? 0.4 : -0.3
      path.setAttribute(
        'd',
        curve(
          knots.map(([x, y], i): Knot => {
            const joint = joints[Math.min(i, last)]
            const give = 1 + loose * Math.sin((Math.PI * i) / last)
            return [x + (joint?.x ?? 0) * give, y + (joint?.y ?? 0) * give]
          }),
        ),
      )
    })
    if (root !== null) {
      const [long = 0, wide = 0, narrow = 0] = root.sizes
      root.path.setAttribute('d', taper(moved, long, wide, narrow))
    }
    for (const { parts, along, at } of hairs) {
      const joint = joints[along]
      if (joint === undefined) continue
      // A month's root is rooted in the strand and trails behind it.
      const lean = limit((joint.vx + joint.vy) * -0.09, 26)
      const value = `translate(${joint.x.toFixed(1)} ${joint.y.toFixed(1)}) rotate(${lean.toFixed(1)} ${at[0]} ${at[1]})`
      for (const part of parts) part.setAttribute('transform', value)
    }
    length.moved = true
  }

  const rest = (length: Length) => {
    for (const joint of length.joints) joint.x = joint.y = joint.vx = joint.vy = 0
    if (!length.moved) return
    length.shape.setAttribute('d', length.rest)
    for (const { path, rest: d } of length.fine) path.setAttribute('d', d)
    length.root?.path.setAttribute('d', length.root.rest)
    for (const { parts } of length.hairs) for (const part of parts) part.removeAttribute('transform')
    length.moved = false
  }
  const quiet = () => {
    cancelAnimationFrame(frame)
    frame = 0
    drawing?.lengths.forEach(rest)
    drawing?.cards.forEach((hanging) => {
      hanging.angle = hanging.speed = 0
      hanging.card.style.removeProperty('rotate')
    })
  }

  const advance = (lengths: readonly Length[], cards: readonly Hanging[]) => {
    const done = new Set<Joint>()
    const pull = new Map<Joint, [number, number]>()
    for (const { joints } of lengths)
      joints.forEach((joint, i) => {
        if (joint.held) return
        const force = pull.get(joint) ?? [0, 0]
        for (const beside of [joints[i - 1], joints[i + 1]]) {
          if (beside === undefined) continue
          force[0] += TENSION * (beside.x - joint.x)
          force[1] += TENSION * (beside.y - joint.y)
        }
        pull.set(joint, force)
      })
    for (const [joint, [fx, fy]] of pull) {
      if (done.has(joint)) continue
      done.add(joint)
      joint.vx += (fx - SET * joint.x - AIR * joint.vx) * STEP
      joint.vy += (fy - SET * joint.y - AIR * joint.vy) * STEP
      joint.x = limit(joint.x + joint.vx * STEP, REACH)
      joint.y = limit(joint.y + joint.vy * STEP, REACH)
    }
    for (const hanging of cards) {
      hanging.speed += (-FALL * hanging.angle - DRAG * hanging.speed) * STEP
      hanging.angle = limit(hanging.angle + hanging.speed * STEP, SWING)
    }
  }

  const tick = (now: number) => {
    const active = road()
    if (active === null) {
      quiet()
      return
    }
    const passed = Math.min(0.05, (now - before) / 1000)
    // A device that cannot keep up gets a road that keeps still, for longer each time.
    slow = now - before > 45 ? slow + 1 : Math.max(0, slow - 0.25)
    if (slow > 16) {
      slow = 0
      still = performance.now() + pause
      pause *= 3
      quiet()
      return
    }
    before = now
    left += passed
    const seen = windowOf(active)
    const lengths = active.lengths.filter((length) => {
      if (near(length, seen)) return true
      rest(length)
      return false
    })
    const cards = active.cards.filter(({ x, width }) => x + width > seen.from && x < seen.to)
    for (; left >= STEP; left -= STEP) advance(lengths, cards)

    let most = 0
    for (const length of lengths) {
      const stirred = length.joints.reduce(
        (peak, { x, y, vx, vy }) => Math.max(peak, Math.hypot(x, y) + Math.hypot(vx, vy) * 0.05),
        0,
      )
      most = Math.max(most, stirred)
      if (stirred > 0.06) put(length)
      else if (length.moved) rest(length)
    }
    for (const { card, angle, speed } of cards) {
      most = Math.max(most, Math.abs(angle) * 4 + Math.abs(speed) * 0.2)
      card.style.rotate = `${angle.toFixed(3)}deg`
    }
    if (most < 0.08) quiet()
    else frame = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (frame !== 0) return
    before = performance.now()
    left = 0
    frame = requestAnimationFrame(tick)
  }

  /** A pointer that passes over the road takes the strands along for a moment. */
  let last: { x: number; y: number } | null = null
  view.addEventListener(
    'pointermove',
    (event) => {
      const from = last
      last = { x: event.clientX, y: event.clientY }
      if (from === null || event.pointerType === 'touch' || view.dataset.dragging !== undefined) return
      const active = road()
      if (active === null) return
      const seen = windowOf(active)
      const at = [(event.clientX - seen.box.left) / seen.scale, (event.clientY - seen.box.top) / seen.scale] as const
      const by = [limit((event.clientX - from.x) / seen.scale, 40), limit((event.clientY - from.y) / seen.scale, 40)] as const
      let caught = false
      for (const length of active.lengths) {
        if (at[0] < length.from - TOUCH || at[0] > length.to + TOUCH || at[1] < length.top - TOUCH || at[1] > length.bottom + TOUCH) continue
        for (const joint of length.joints) {
          if (joint.held) continue
          const far = Math.hypot(joint.at[0] + joint.x - at[0], joint.at[1] + joint.y - at[1]) / TOUCH
          if (far > 1) continue
          // Held while the pointer is close, so it is carried along. Tension takes it back after.
          const hold = (1 - far * far) ** 2
          joint.x = limit(joint.x + by[0] * hold * 0.35, REACH)
          joint.y = limit(joint.y + by[1] * hold * 0.8, REACH)
          joint.vx = by[0] * hold * 4
          joint.vy = by[1] * hold * 10
          caught = true
        }
      }
      if (caught) wake()
    },
    on,
  )
  view.addEventListener('pointerleave', () => (last = null), on)

  /** Everything on the field has weight, so it lags when the field sets off and swings on when it stops. */
  const carried = () => {
    const active = road()
    if (active === null) {
      place = null
      return
    }
    const box = active.svg.getBoundingClientRect()
    const now = performance.now()
    const past = place
    const passed = past === null ? 0 : (now - past.at) / 1000
    if (past === null || past.wide !== box.width || passed > 0.12) {
      place = { x: box.left, y: box.top, vx: 0, vy: 0, at: now, wide: box.width }
      return
    }
    if (passed < 0.004) return
    const vx = limit((box.left - past.x) / passed, 4000)
    const vy = limit((box.top - past.y) / passed, 4000)
    const [ax, ay] = [vx - past.vx, vy - past.vy]
    place = { x: box.left, y: box.top, vx, vy, at: now, wide: box.width }
    if (Math.hypot(ax, ay) < 60) return
    const seen = windowOf(active)
    // A jolt also lets the road drop a little under its own weight.
    const drop = Math.min(240, Math.hypot(ax, ay) * 0.12)
    for (const length of active.lengths) {
      if (!near(length, seen)) continue
      const middle = length.joints.length - 1
      length.joints.forEach((joint, i) => {
        if (joint.held) return
        const slack = Math.sin((Math.PI * i) / middle)
        joint.vx -= limit(ax * 0.035, 90)
        joint.vy -= limit(ay * 0.045, 120) - (active.across ? drop * slack : 0)
        if (!active.across) joint.vx += (i % 8 < 4 ? drop : -drop) * slack * 0.5
      })
    }
    for (const hanging of active.cards) hanging.speed += limit(ax * 0.03, 34)
    wake()
  }

  return {
    carried,
    pressed: (stage) => {
      const active = road()
      const rim = stage.querySelector<SVGCircleElement>('.route-station-rim')
      if (active === null || rim === null) return
      const [x, y] = [rim.cx.baseVal.value, rim.cy.baseVal.value]
      for (const { joints } of active.lengths)
        for (const joint of joints) {
          const far = Math.hypot(joint.at[0] - x, joint.at[1] - y) / 130
          if (far < 1 && !joint.held) joint.vy += 230 * (1 - far)
        }
      wake()
    },
    stop: () => {
      listeners.abort()
      quiet()
    },
  }
}
