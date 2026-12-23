import { StepCategory, StepEdgeKind, type OwnKindIcon, type OwnKindTone } from '@/domain/enums'
import type { GraphStep } from '@/domain/graph/types'

import { above, CARD, DAYS_PER_MONTH, LABEL, type Density, type PlacedEdge, type PlacedNode } from './layout'
import { FINE, FINE_ON_ARM, knotAt, lightCurve, round, strands, taper, type Knot } from './strands'

/**
 * The primitives. These are the only hand-drawn shapes in the product: every road and ribbon
 * is route data put through the layout pass into them (invariant 24). They receive geometry
 * and a category, never a route's id, slug, title or destination.
 *
 * Colours are references to the palette in `globals.css`, so there is one source for them.
 * Colour never carries a meaning alone: the category is also an icon and a word.
 */
export interface CategoryStyle {
  /** Tint behind a mark. */
  readonly fill: string
  /** Label and icon. AA against both `fill` and the page. */
  readonly ink: string
  /** The stretch of road. 3:1 against the page. */
  readonly line: string
  /** 24x24 stroke path. */
  readonly icon: string
}

export const CATEGORY_STYLE: Record<StepCategory, CategoryStyle> = {
  // A sheet with one corner cut and two lines of writing.
  documents_preparation: {
    fill: 'var(--color-cat-documents-fill)',
    ink: 'var(--color-cat-documents-ink)',
    line: 'var(--color-cat-documents-line)',
    icon: 'M6.5 2.5H14L19.5 8V20a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 20V4a1.5 1.5 0 0 1 1.5-1.5zM9.5 12h5.5M9.5 17h2.5',
  },
  // A letter inside a speech bubble: language, and the tests that measure it.
  language_testing: {
    fill: 'var(--color-cat-language-fill)',
    ink: 'var(--color-cat-language-ink)',
    line: 'var(--color-cat-language-line)',
    icon: 'M4 2.5h16A1.5 1.5 0 0 1 21.5 4v12a1.5 1.5 0 0 1-1.5 1.5h-8L7 21.5v-4H4A1.5 1.5 0 0 1 2.5 16V4A1.5 1.5 0 0 1 4 2.5zM8 14l4-8 4 8M9.5 11.5h5',
  },
  // A mortarboard with its tassel.
  admission_university: {
    fill: 'var(--color-cat-admission-fill)',
    ink: 'var(--color-cat-admission-ink)',
    line: 'var(--color-cat-admission-line)',
    icon: 'M11.5 4 2 9l9.5 5L21 9zM6 12.5V18q5.5 3.5 11 0v-5.5M21.5 9.5V16',
  },
  // Two banknotes: funding, fees and proof of funds.
  funding_scholarship: {
    fill: 'var(--color-cat-funding-fill)',
    ink: 'var(--color-cat-funding-ink)',
    line: 'var(--color-cat-funding-line)',
    icon: 'M4 4h11.5A1.5 1.5 0 0 1 17 5.5v7a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 4zM9.75 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3M21.5 9v9a1.5 1.5 0 0 1-1.5 1.5H7.5',
  },
  // A closed passport. No tick, stamp or shield, because nothing here is verified by the site.
  immigration_visa: {
    fill: 'var(--color-cat-immigration-fill)',
    ink: 'var(--color-cat-immigration-ink)',
    line: 'var(--color-cat-immigration-line)',
    icon: 'M6.5 2.5h11A1.5 1.5 0 0 1 19 4v16a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4a1.5 1.5 0 0 1 1.5-1.5zM12 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M9.5 17.5h5',
  },
  // An aircraft climbing away. Departure closes the road.
  travel_departure: {
    fill: 'var(--color-cat-travel-fill)',
    ink: 'var(--color-cat-travel-ink)',
    line: 'var(--color-cat-travel-line)',
    icon: 'M21.5 2.5 7.3 16.7M2.5 6.8l13.3 1.4 1.4 13.3M2.3 15.8l5 .9.9 5',
  },
  // A map pin: a place on the road that none of the six describes.
  other_stage: {
    fill: 'var(--color-cat-other-fill)',
    ink: 'var(--color-cat-other-ink)',
    line: 'var(--color-cat-other-line)',
    icon: 'M12 21.5s7-6.2 7-11.5a7 7 0 1 0-14 0c0 5.3 7 11.5 7 11.5zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  },
}

/**
 * The colours a contributor can give a stage of their own kind. Each token is written out in
 * full, because the stylesheet leaves out a token it cannot find by name.
 */
export const OWN_TONE: Record<OwnKindTone, Omit<CategoryStyle, 'icon'>> = {
  tone_brown: CATEGORY_STYLE.other_stage,
  tone_plum: {
    fill: 'var(--color-own-plum-fill)',
    ink: 'var(--color-own-plum-ink)',
    line: 'var(--color-own-plum-line)',
  },
  tone_navy: {
    fill: 'var(--color-own-navy-fill)',
    ink: 'var(--color-own-navy-ink)',
    line: 'var(--color-own-navy-line)',
  },
  tone_olive: {
    fill: 'var(--color-own-olive-fill)',
    ink: 'var(--color-own-olive-ink)',
    line: 'var(--color-own-olive-line)',
  },
  tone_gold: {
    fill: 'var(--color-own-gold-fill)',
    ink: 'var(--color-own-gold-ink)',
    line: 'var(--color-own-gold-line)',
  },
  tone_grey: {
    fill: 'var(--color-own-grey-fill)',
    ink: 'var(--color-own-grey-ink)',
    line: 'var(--color-own-grey-line)',
  },
}

/** The icons they can give it, in the same line and on the same grid as the six above. */
export const OWN_ICON: Record<OwnKindIcon, string> = {
  icon_pin: CATEGORY_STYLE.other_stage.icon,
  icon_exam: 'M16.5 3.5l4 4L8.5 19.5 3.5 20.5l1-5zM13.5 6.5l4 4M13 20.5h7.5',
  icon_interview: 'M3.5 3.5h11v8h-6l-3 3v-3h-2zM17.5 8.5h3v8h-2v3l-3-3h-5v-2',
  icon_work: 'M4 7.5h16A1.5 1.5 0 0 1 21.5 9v9.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5zM8.5 7.5V4h7v3.5M2.5 13h19M12 11.5v3',
  icon_office: 'M5 21V4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5V21M2.5 21h19M9 7.5h1.5M13.5 7.5H15M9 12h1.5M13.5 12H15M10 21v-4h4v4',
  icon_home: 'M3 11.5 12 3.5l9 8M5.5 9.5V20.5h13V9.5M10 20.5v-6h4v6',
  icon_health: 'M9 3.5h6V9h5.5v6H15v5.5H9V15H3.5V9H9z',
  icon_calendar: 'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v13a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5v-13A1.5 1.5 0 0 1 4.5 5zM3 10.5h18M8 2.5V7M16 2.5V7M8 15.5h3',
  icon_waiting: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.5V12l3.5 2.5',
  icon_letter: 'M4 5h16A1.5 1.5 0 0 1 21.5 6.5v11A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 5zM3 6.5l9 7 9-7',
  icon_phone: 'M5 3h4l2 5-2.5 2a12 12 0 0 0 5.5 5.5l2-2.5 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z',
  icon_payment: 'M4 5h16A1.5 1.5 0 0 1 21.5 6.5v11A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 5zM2.5 10h19M6 15h4',
  icon_online: 'M5.5 4h13A1.5 1.5 0 0 1 20 5.5V15H4V5.5A1.5 1.5 0 0 1 5.5 4zM2 19.5h20L20 15H4z',
  icon_photo: 'M4 7h3.5l2-3h5l2 3H20a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V8.5A1.5 1.5 0 0 1 4 7zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7',
  icon_book: 'M12 6.5C9.5 4.5 6 4 2.5 4v14.5c3.5 0 7 .5 9.5 2.5 2.5-2 6-2.5 9.5-2.5V4C18 4 14.5 4.5 12 6.5zM12 6.5V21',
  icon_people: 'M9 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M2.5 20c0-3.5 2.5-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 15c2.3.7 3.5 2.5 3.5 5',
}

/** How one stage is drawn: by its kind, or as its contributor chose when the kind is their own. */
export function stageStyle({ category, own }: Pick<GraphStep, 'category' | 'own'>): CategoryStyle {
  const style = CATEGORY_STYLE[category]
  if (category !== StepCategory.other_stage || !own) return style
  return {
    ...(own.tone === null ? style : OWN_TONE[own.tone]),
    icon: own.icon === null ? style.icon : OWN_ICON[own.icon],
  }
}

/** One stage's icon, scaled from its 24x24 grid and centred on (cx, cy). */
export function CategoryIcon({
  style,
  cx,
  cy,
  size,
  colour,
}: {
  style: CategoryStyle
  cx: number
  cy: number
  size: number
  colour?: string
}) {
  return (
    <g
      transform={`translate(${round(cx - size / 2)} ${round(cy - size / 2)}) scale(${size / 24})`}
      fill="none"
      stroke={colour ?? style.ink}
      strokeWidth={36 / size}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={style.icon} />
    </g>
  )
}

/* ── The road ────────────────────────────────────────────────────────────────────────────── */

/** The strand that carries the route, and the fine ones that weave about it. */
const mainOf = ({ flow }: Density): number => (flow === 'across' ? 5 : 4)
const THIN = 1.4
/** How far a fine strand may leave the main one. */
const spreadOf = ({ flow }: Density): number => (flow === 'across' ? 7.5 : 5.5)
/** The number's wide foot on the road. */
const FOOT = 13

/** The light on a number. Each flow has its own, so a hidden drawing never lends it to a shown one. */
const shadeId = ({ flow }: Density) => `vx-shade-${flow}`
/** Every length of road is written once and drawn from there. `scope` is one drawing on the page. */
export const lengthId = (scope: string, id: string) => `${scope}-${id}`

export function RoadLight({ density }: { density: Density }) {
  return (
    <defs>
      <linearGradient id={shadeId(density)} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--color-road-line)" stopOpacity={0.1} />
        <stop offset="0.5" stopColor="var(--color-road-line)" stopOpacity={0} />
        <stop offset="1" stopColor="var(--color-road-edge)" stopOpacity={0.12} />
      </linearGradient>
    </defs>
  )
}

export type Arm = typeof StepEdgeKind.alternative | 'optional' | undefined

const dashOf = (arm: Arm): string | undefined => (arm === 'optional' ? '9 7' : undefined)

/**
 * The main strand. One that belongs to a choice is hollow, and one that only some people take is
 * broken, so a branch never looks compulsory.
 */
export function RoadLine({ href, colour, arm, density }: { href: string; colour: string; arm: Arm; density: Density }) {
  return (
    <g fill="none" strokeLinecap="round">
      <use className="vx-strand" href={href} stroke={colour} strokeWidth={mainOf(density)} strokeDasharray={dashOf(arm)} />
      {arm === StepEdgeKind.alternative ? (
        <use className="vx-strand-hollow" href={href} stroke="var(--color-surface)" strokeWidth={mainOf(density) - 2.8} />
      ) : null}
    </g>
  )
}

/** One length of the bundle: the main strand, and the fine ones it draws together at both ends. */
function Bundle({ line, href, colour, arm, density, spread, seed }: {
  line: readonly Knot[]
  href: string
  colour: string
  arm: Arm
  density: Density
  spread: number
  seed: number
}) {
  return (
    <>
      <g data-fine="" fill="none" stroke={colour} strokeWidth={THIN} strokeLinecap="round" strokeDasharray={dashOf(arm)}>
        {strands(line, arm === undefined ? FINE : FINE_ON_ARM, spread, seed).map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <RoadLine href={href} colour={colour} arm={arm} density={density} />
    </>
  )
}

/** The lengths of one drawing, by name. */
export function RoadLengths({ edges, nodes, scope }: {
  edges: readonly PlacedEdge[]
  nodes: readonly PlacedNode[]
  scope: string
}) {
  return (
    <defs>
      <g id={scope}>
        {edges.map(({ edge, line }) => (
          <path key={edge.id} id={lengthId(scope, edge.id)} d={lightCurve(line)} />
        ))}
        {nodes.map(({ step, line }) => (
          <path key={step.id} id={lengthId(scope, step.id)} d={lightCurve(line)} />
        ))}
      </g>
    </defs>
  )
}

/**
 * The road before any stage's colour: a sheath in the colour of the ground, which only shows where
 * a flower lies under it, the shade the bundle casts, and the lengths that lead from one stage to
 * the next. Those are plain thread, so the stages carry the colour.
 */
export function RoadBed({ edges, density, scope }: {
  edges: readonly PlacedEdge[]
  density: Density
  scope: string
}) {
  const wide = spreadOf(density) * 2 + 2
  return (
    <g aria-hidden="true">
      <g className="vx-road-casing" fill="none" strokeLinecap="round">
        <use href={`#${scope}`} stroke="var(--color-surface-muted)" strokeWidth={wide} opacity={0.6} />
        {/* Darker towards the middle, which the eye reads as one soft shade under the bundle. */}
        {[1, 0.68, 0.36].map((part) => (
          <use key={part} href={`#${scope}`} stroke="var(--color-road-edge)" strokeWidth={round(wide * part)} opacity={0.035} transform="translate(0 4)" />
        ))}
      </g>
      {edges.map(({ edge, line, arm }, i) => (
        <g key={edge.id} data-length={lengthId(scope, edge.id)}>
          <Bundle line={line} href={`#${lengthId(scope, edge.id)}`} colour="var(--color-control)" arm={arm} density={density} spread={spreadOf(density) * 0.75} seed={i} />
        </g>
      ))}
    </g>
  )
}

/**
 * Light along one side of the main strand, broken as it is on a fibre that turns. The strand down
 * the page is thinner, and there a broken light would read as the dashes on a street.
 */
export function RoadGlint({ scope, density }: { scope: string; density: Density }) {
  const across = density.flow === 'across'
  return (
    <use
      aria-hidden="true"
      className="vx-glint"
      href={`#${scope}`}
      fill="none"
      stroke="var(--color-surface)"
      strokeWidth={0.9}
      strokeLinecap="round"
      strokeDasharray={across ? '22 7 9 5 34 11 5 8' : undefined}
      opacity={across ? 0.42 : 0.26}
      transform={across ? 'translate(0 -1.3)' : 'translate(-1 0)'}
    />
  )
}

/** The road a stage takes up, in its own colour, with a fine root for every month it lasts. */
export function StageStretch({
  node,
  density,
  arm,
  faded,
  scope,
}: {
  node: PlacedNode
  density: Density
  arm: Arm
  faded: boolean
  scope: string
}) {
  const across = density.flow === 'across'
  const colour = stageStyle(node.step).line
  const months = (node.step.typicalDurationDays ?? 0) / DAYS_PER_MONTH
  const root = [across ? 58 : 34, FOOT, arm === undefined ? mainOf(density) : 1] as const
  const roots = months < 3 ? 0 : Math.min(60, Math.floor(months))
  const hairs = Array.from({ length: roots }, (_, i) => {
    const [x, y] = knotAt(node.line, (i + 1) / (months + 1)).map(Math.round) as [number, number]
    const half = (i + 1) % 6 === 0
    // They lean and differ a little, the same way every time.
    const vary = ((node.ordinal * 7 + i * 5) % 9) - 4
    const long = across ? 20 + vary + (half ? 4 : 0) : 9 + (half ? 2 : 0)
    const lean = across ? 9 + vary : 5
    const up = Math.round(long / 2)
    return across
      ? { half, tip: [x, y - long] as const, path: `M${x - lean} ${y}q${lean}-3 ${lean}-${long}` }
      : { half, tip: [x - long, y] as const, path: `M${x} ${y - lean}q-${up} 0-${long} ${lean}` }
  })
  return (
    <g data-length={lengthId(scope, node.step.id)} opacity={faded ? 0.45 : undefined}>
      {roots === 0 ? null : (
        <>
          <g data-hairs="" fill="none" stroke={colour} strokeWidth={THIN} strokeLinecap="round">
            {hairs.map(({ path }, i) => (
              <path key={i} d={path} />
            ))}
          </g>
          {hairs.map(({ tip: [x, y], half }, i) => (
            <circle key={i} cx={x} cy={y} r={(across ? 2.4 : 1.7) + (half ? 1.3 : 0)} fill={colour} />
          ))}
        </>
      )}
      <Bundle line={node.line} href={`#${lengthId(scope, node.step.id)}`} colour={colour} arm={arm} density={density} spread={spreadOf(density)} seed={node.ordinal} />
      <path data-root={root.join(' ')} d={taper(node.line, ...root)} fill={colour} />
    </g>
  )
}

export interface StationText {
  readonly category: string
  readonly duration: string
  readonly start?: string
  readonly caption?: string
  /** Added, removed, changed, or the reader's own progress. */
  readonly state?: string
  readonly details: readonly string[]
}

const STATION = 13

/**
 * One corner of a continuous curve, from the end of one side to the start of the next. It begins
 * at 1.53 times the radius, so the straight side eases into it with no visible join.
 */
function corner(x: number, y: number, r: number, [ax, ay]: [number, number], [bx, by]: [number, number]): string {
  // `a` points back along the side it arrives on, `b` along the side it leaves by.
  const at = (a: number, b: number) => `${round(x + (a * ax + b * bx) * r)} ${round(y + (a * ay + b * by) * r)}`
  return `L ${at(1.529, 0)} C ${at(1.088, 0)} ${at(0.868, 0)} ${at(0.631, 0.075)} C ${at(0.373, 0.169)} ${at(0.169, 0.373)} ${at(0.075, 0.631)} C ${at(0, 0.868)} ${at(0, 1.088)} ${at(0, 1.529)}`
}

/** A tile with continuous corners. With `flat` its lower edge is straight, as a card's head is. */
function tile(x: number, y: number, width: number, height: number, r: number, flat = false): string {
  const [right, bottom] = [x + width, y + height]
  const top = `${corner(x, y, r, [0, 1], [1, 0])} ${corner(right, y, r, [-1, 0], [0, 1])}`
  if (flat) return `M ${round(x)} ${round(bottom)} ${top} L ${round(right)} ${round(bottom)} Z`
  return `M ${round(x)} ${round(y + height / 2)} ${top} ${corner(right, bottom, r, [0, -1], [-1, 0])} ${corner(x, bottom, r, [1, 0], [0, -1])} Z`
}

const CARD_RADIUS = 12

function CardGround({ node, height, fill, line, selected, className }: {
  node: PlacedNode
  height: number
  fill: string
  line: string
  selected: boolean
  className?: string
}) {
  const { x, y, width } = node.card
  const outline = tile(x, y, width, height, CARD_RADIUS)
  return (
    <g className={className}>
      <path className="route-card-ground" d={outline} fill="var(--color-surface)" />
      <path d={tile(x, y, width, CARD.head, CARD_RADIUS, true)} fill={fill} />
      <path
        className="route-station-hit"
        d={outline}
        fill="transparent"
        stroke={selected ? line : 'var(--color-hairline)'}
        strokeWidth={selected ? 2 : 1}
      />
    </g>
  )
}

/** One stage: its number on the road, and a card with its whole name and how long it takes. */
export function Station({
  node,
  density,
  text,
  completed,
  selected,
  disrupted,
}: {
  node: PlacedNode
  density: Density
  text: StationText
  completed: boolean
  selected: boolean
  /** The words for a disruption, when there is one. */
  disrupted?: string
}) {
  const { station, step, card } = node
  const across = density.flow === 'across'
  const style = stageStyle(step)
  const x = card.x + CARD.pad
  const right = card.x + card.width - CARD.pad
  const middle = card.y + CARD.head / 2
  const first = card.y + CARD.head + CARD.first
  const foot = first + (node.lines.length - 1) * LABEL.line + CARD.foot
  const months = (step.typicalDurationDays ?? 0) / DAYS_PER_MONTH
  const over = above(months, node.captioned)
  const ink = 'var(--color-ink-900)'
  const quiet = 'var(--color-ink-500)'
  // A name of the contributor's own can need the whole line. The start is also in the panel.
  const start = text.start !== undefined && text.category.length + text.start.length > 25 ? undefined : text.start
  const small = text.duration.length + (text.state?.length ?? 0) > 27 ? 12 : 14
  const ground = { node, fill: style.fill, line: style.line, selected }
  const facts = text.details.length
  const open = card.height + (facts === 0 ? 0 : facts * LABEL.detail + 8)

  return (
    <g
      data-step-id={step.id}
      data-selected={selected ? 'true' : undefined}
      opacity={step.archived ? 0.65 : undefined}
    >
      <g className="vx-mid">
        {text.caption === undefined ? null : (
          <text className="vx-field-text" x={card.x} y={across ? station.y - over.caption : card.y - 9} fill={ink} fontSize={14} fontWeight={600}>
            {text.caption}
          </text>
        )}
        <g className="route-stage-card">
          <CardGround {...ground} height={card.height} />
          {facts === 0 ? null : <CardGround {...ground} height={open} className="vx-near" />}
          <path d={tile(x - 4, middle - 12, 24, 24, 6)} fill={style.line} />
          <CategoryIcon style={style} cx={x + 8} cy={middle} size={15} colour="var(--color-surface)" />
          <text x={x + 28} y={middle + 4.5} fill={style.ink} fontSize={LABEL.meta} fontWeight={600}>
            {text.category}
          </text>
          {start === undefined ? null : (
            <text x={right} y={middle + 4.5} fill={style.ink} fontSize={LABEL.meta} textAnchor="end">
              {start}
            </text>
          )}
          <text className="route-station-name" fill={ink} fontSize={LABEL.size} fontWeight={650}>
            {node.lines.map((line, i) => (
              <tspan key={i} x={x} y={first + i * LABEL.line}>
                {line}
              </tspan>
            ))}
          </text>
          <text x={x} y={foot} fill={quiet} fontSize={small} fontWeight={500}>
            {text.duration}
          </text>
          {text.state === undefined ? null : (
            <text x={right} y={foot} fill={style.ink} fontSize={small} fontWeight={650} textAnchor="end">
              {text.state}
            </text>
          )}
          {text.details.length === 0 ? null : (
            <text className="vx-near" fill="var(--color-ink-700)" fontSize={12}>
              {text.details.map((line, i) => (
                <tspan key={i} x={x} y={foot + 23 + i * LABEL.detail}>
                  {line}
                </tspan>
              ))}
            </text>
          )}
        </g>
      </g>

      {/* The number stays on the road, so the road alone still reads when a reader zooms out. */}
      <g className="vx-steady route-station-mark">
        <circle className="route-station-rim" cx={station.x} cy={station.y} r={STATION + 2} fill="var(--color-surface)" />
        <circle
          cx={station.x}
          cy={station.y}
          r={STATION}
          fill={style.ink}
          stroke={selected ? 'var(--color-accent)' : 'none'}
          strokeWidth={3}
        />
        <circle cx={station.x} cy={station.y} r={STATION} fill={`url(#${shadeId(density)})`} />
        {completed ? (
          <path
            d={`M ${station.x - 5} ${station.y + 0.5} l 3.5 3.5 l 6.5 -7`}
            fill="none"
            stroke="var(--color-surface)"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <text x={station.x} y={station.y + 4.5} fill="var(--color-surface)" fontSize={13} fontWeight={700} textAnchor="middle">
            {node.ordinal}
          </text>
        )}
      </g>

      {across && months >= 6 ? (
        <text className="vx-steady-text vx-field-text" x={station.x + node.stretch / 2} y={station.y - over.length} fill={ink} fontSize={15} fontWeight={650} textAnchor="middle">
          {text.duration}
        </text>
      ) : null}
      {disrupted === undefined ? null : <Warning x={station.x + 13} y={station.y - 13} label={disrupted} />}
    </g>
  )
}

/** Something is wrong here right now. Apart from a permanent change in shape and in words. */
function Warning({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <title>{label}</title>
      <path d={`M ${x} ${y - 9} l 9 16 h -18 Z`} fill="var(--color-caution-50)" stroke="var(--color-caution-900)" strokeWidth={1.5} strokeLinejoin="round" />
      <path d={`M ${x} ${y - 3} v 4 M ${x} ${y + 4} v 0.5`} stroke="var(--color-caution-900)" strokeWidth={1.75} strokeLinecap="round" />
    </g>
  )
}

/* ── The ribbon ──────────────────────────────────────────────────────────────────────────── */

/**
 * One stage of the ribbon. Along the band it is measured in percent and across it in pixels,
 * so the band fills any width without stretching its icons. It carries no words: the drawing's
 * accessible name lists every stage, and the road names them all.
 */
export function RibbonSegment({
  node,
  extent,
  share,
  name,
  hollow,
  marked,
  selected,
  faded,
}: {
  node: PlacedNode
  /** Length of the whole band, in layout units. */
  extent: number
  /** This stage as a part of the space the band may use. Decides whether an icon fits. */
  share: number
  name: string
  /** Removed, or never timed. Drawn as an outline, so it claims no length. */
  hollow: boolean
  /** Added, changed or disrupted. */
  marked: boolean
  selected: boolean
  faded: boolean
}) {
  const style = stageStyle(node.step)
  const percent = (value: number) => `${Math.round((value / extent) * 10000) / 100}%`
  const top = node.y - node.height / 2
  const size = Math.min(16, node.height - 8)
  const icon = size >= 8 && share >= 0.026
  // A thin stage keeps its colour inside the line that marks it.
  const line = !selected ? 1.5 : node.height < 20 ? 1.5 : 2.5
  return (
    <g data-step-id={node.step.id} data-selected={selected ? 'true' : undefined}>
      <title>{name}</title>
      <rect
        x={percent(node.x - node.width / 2)}
        y={top}
        width={percent(node.width)}
        height={node.height}
        fill={hollow ? style.fill : style.line}
        fillOpacity={faded ? 0.4 : undefined}
        stroke="var(--color-surface)"
        strokeWidth={1.5}
      />
      {hollow || marked || selected ? (
        <rect
          x={percent(node.x - node.width / 2)}
          y={top + (selected ? line / 2 : 2)}
          width={percent(node.width)}
          height={node.height - (selected ? line : 4)}
          fill="none"
          stroke={selected ? 'var(--color-ink-900)' : hollow ? style.ink : 'var(--color-surface)'}
          strokeWidth={line}
          strokeDasharray={selected ? undefined : '4 3'}
        />
      ) : null}
      {icon ? (
        <svg x={percent(node.x)} y={node.y} overflow="visible" className={share >= 0.07 ? undefined : 'hidden lg:block'}>
          <CategoryIcon style={style} cx={0} cy={0} size={size} colour={hollow || faded ? style.ink : 'var(--color-surface)'} />
        </svg>
      ) : null}
    </g>
  )
}
