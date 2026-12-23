import { StepEdgeKind, type StepCategory } from '@/domain/enums'

import { CARD, DAYS_PER_MONTH, LABEL, type Density, type PlacedEdge, type PlacedNode } from './layout'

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

/** One category icon, scaled from its 24x24 grid and centred on (cx, cy). */
export function CategoryIcon({
  category,
  cx,
  cy,
  size,
  colour,
}: {
  category: StepCategory
  cx: number
  cy: number
  size: number
  colour?: string
}) {
  const style = CATEGORY_STYLE[category]
  return (
    <g
      transform={`translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 24})`}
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

const ROAD_WIDTH = 11
const ARM_WIDTH = 8
/** A stage's own colour, laid inside the road with a rim of it left on both sides. */
const INLAY = 8

/** The light on a number. Each flow has its own, so a hidden drawing never lends it to a shown one. */
const shadeId = ({ flow }: Density) => `vx-shade-${flow}`

export function RoadLight({ density }: { density: Density }) {
  return (
    <defs>
      <linearGradient id={shadeId(density)} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--color-road-line)" stopOpacity={0.16} />
        <stop offset="0.5" stopColor="var(--color-road-line)" stopOpacity={0} />
        <stop offset="1" stopColor="var(--color-road-edge)" stopOpacity={0.28} />
      </linearGradient>
    </defs>
  )
}

export type Arm = typeof StepEdgeKind.alternative | 'optional' | undefined

const widthOf = (arm: Arm): number => (arm === undefined ? ROAD_WIDTH : ARM_WIDTH)
const dashOf = (arm: Arm): string | undefined => (arm === 'optional' ? '10 6' : undefined)

/**
 * A plain length of road. One that belongs to a choice is hollow, and one that only some people
 * take is broken, so a branch never looks compulsory.
 */
export function RoadLine({ path, colour, arm, faded = false }: { path: string; colour: string; arm: Arm; faded?: boolean }) {
  return (
    <g fill="none" strokeOpacity={faded ? 0.4 : undefined}>
      <path d={path} stroke={colour} strokeWidth={widthOf(arm)} strokeDasharray={dashOf(arm)} />
      {arm === StepEdgeKind.alternative ? (
        <path d={path} stroke="var(--color-surface)" strokeWidth={ARM_WIDTH - 3.5} strokeOpacity={1} />
      ) : null}
    </g>
  )
}

/** The line a stage's own road follows. */
function stretchPath({ station: { x, y }, stretch }: PlacedNode, across: boolean): string {
  return across ? `M ${x} ${y} L ${x + stretch} ${y}` : `M ${x} ${y} L ${x} ${y + stretch}`
}

/**
 * The whole road before any stage's colour: a pale kerb with its shade on the ground, and a
 * channel sunk into it. Each layer is drawn for every length before the next layer starts, so
 * roads that meet become one surface and no edge or shade ever crosses another road.
 */
export function RoadBed({ edges, nodes, density, armOf }: {
  edges: readonly PlacedEdge[]
  nodes: readonly PlacedNode[]
  density: Density
  armOf: (node: PlacedNode) => Arm
}) {
  const across = density.flow === 'across'
  const stretches = nodes.map((node) => ({
    id: node.step.id,
    // A little long, so the next length starts on it and no seam shows.
    path: stretchPath({ ...node, stretch: node.stretch + 1 }, across),
    arm: armOf(node),
    flare: undefined,
  }))
  const roads = edges.map(({ edge, path, arm, flare }) => ({ id: edge.id, path, arm, flare }))
  const all = [...roads, ...stretches]
  // A branch stage draws its own road in its own colour, so it has no channel to lie in.
  const channel = [...roads, ...stretches.filter(({ arm }) => arm === undefined)]
  const layer = (lengths: readonly { id: string; path: string; arm: Arm; flare: string | undefined }[], extra: number, dashed = false) =>
    lengths.map(({ id, path, arm, flare }) => {
      const width = widthOf(arm) + extra
      return (
        <g key={id} strokeWidth={width} strokeLinecap={arm === undefined ? 'round' : undefined}>
          <path d={path} strokeDasharray={dashed ? dashOf(arm) : undefined} />
          {flare === undefined ? null : <path d={flare} />}
        </g>
      )
    })
  return (
    <g aria-hidden="true" fill="none" strokeLinejoin="round">
      <g className="vx-road-casing" strokeLinecap="round">
        {/* Thin steps a pixel apart, which the eye reads as one soft shade. */}
        {[14, 12, 10, 8, 6, 4].map((extra) => (
          <g key={extra} stroke="var(--color-road-edge)" opacity={0.022} transform="translate(0 3.5)">
            {layer(all, extra)}
          </g>
        ))}
        <g stroke="var(--color-surface)">{layer(all, 3)}</g>
      </g>
      {/* The light comes from above, so the near wall of the channel is the dark one. */}
      <g stroke="var(--color-road-edge)">{layer(channel, 0, true)}</g>
      <g stroke="var(--color-road-surface)" transform="translate(0.2 0.5)">{layer(channel, -1, true)}</g>
      <g stroke="var(--color-surface)">
        {layer(channel.filter(({ arm }) => arm === StepEdgeKind.alternative), -3.5)}
      </g>
    </g>
  )
}

/** A stage's colour lying in the road: lit along its upper edge, in shade along its lower one. */
function Inlay({ node, across, colour, faded }: { node: PlacedNode; across: boolean; colour: string; faded: boolean }) {
  const { x, y } = node.station
  const long = node.stretch - INLAY / 2
  const line = (off: number) =>
    across ? `M ${x} ${y + off} L ${x + long} ${y + off}` : `M ${x + off} ${y} L ${x + off} ${y + long}`
  return (
    <g fill="none" strokeLinecap="round" opacity={faded ? 0.45 : undefined}>
      <path d={line(0)} stroke={colour} strokeWidth={INLAY} />
      <path d={line(INLAY / 2 - 1)} stroke="var(--color-road-edge)" strokeWidth={2} strokeOpacity={0.14} />
      <path d={line(0)} stroke="var(--color-road-line)" strokeWidth={0.75} strokeDasharray="5 9" strokeOpacity={0.6} />
    </g>
  )
}

/** The road a stage takes up, in its category's colour, with a post at every month. */
export function StageStretch({
  node,
  density,
  arm,
  faded,
}: {
  node: PlacedNode
  density: Density
  arm: Arm
  faded: boolean
}) {
  const { x, y } = node.station
  const across = density.flow === 'across'
  const colour = CATEGORY_STYLE[node.step.category].line
  const months = (node.step.typicalDurationDays ?? 0) / DAYS_PER_MONTH
  const posts = months < 3 ? 0 : Math.min(60, Math.floor(months))
  const edge = widthOf(arm) / 2 + 3
  return (
    <g aria-hidden="true">
      {arm === undefined ? (
        <Inlay node={node} across={across} colour={colour} faded={faded} />
      ) : (
        <RoadLine path={stretchPath(node, across)} colour={colour} arm={arm} faded={faded} />
      )}
      {Array.from({ length: posts }, (_, i) => {
        const at = (node.stretch * (i + 1)) / (months + 1)
        const long = (i + 1) % 6 === 0 ? 9 : 5
        return (
          <path
            key={i}
            d={across ? `M ${x + at} ${y - edge} v ${-long}` : `M ${x - edge} ${y + at} h ${-long + 2}`}
            stroke="var(--color-control)"
            strokeWidth={1}
          />
        )
      })}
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
  const at = (a: number, b: number) => `${x + (a * ax + b * bx) * r} ${y + (a * ay + b * by) * r}`
  return `L ${at(1.529, 0)} C ${at(1.088, 0)} ${at(0.868, 0)} ${at(0.631, 0.075)} C ${at(0.373, 0.169)} ${at(0.169, 0.373)} ${at(0.075, 0.631)} C ${at(0, 0.868)} ${at(0, 1.088)} ${at(0, 1.529)}`
}

/** A tile with continuous corners. With `flat` its lower edge is straight, as a card's head is. */
function tile(x: number, y: number, width: number, height: number, r: number, flat = false): string {
  const [right, bottom] = [x + width, y + height]
  const top = `${corner(x, y, r, [0, 1], [1, 0])} ${corner(right, y, r, [-1, 0], [0, 1])}`
  if (flat) return `M ${x} ${bottom} ${top} L ${right} ${bottom} Z`
  return `M ${x} ${y + height / 2} ${top} ${corner(right, bottom, r, [0, -1], [-1, 0])} ${corner(x, bottom, r, [1, 0], [0, -1])} Z`
}

const CARD_RADIUS = 16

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
        strokeWidth={selected ? 3 : 1}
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
  const style = CATEGORY_STYLE[step.category]
  const x = card.x + CARD.pad
  const right = card.x + card.width - CARD.pad
  const middle = card.y + CARD.head / 2
  const first = card.y + CARD.head + CARD.first
  const foot = first + (node.lines.length - 1) * LABEL.line + CARD.foot
  const months = Math.round((step.typicalDurationDays ?? 0) / DAYS_PER_MONTH)
  const ink = 'var(--color-ink-900)'
  const quiet = 'var(--color-ink-500)'
  const ground = { node, fill: style.fill, line: style.line, selected }

  return (
    <g
      data-step-id={step.id}
      data-selected={selected ? 'true' : undefined}
      opacity={step.archived ? 0.65 : undefined}
    >
      <g className="vx-mid">
        {text.caption === undefined ? null : (
          <text className="vx-field-text" x={card.x} y={across ? station.y - 30 : card.y - 9} fill={ink} fontSize={14} fontWeight={600}>
            {text.caption}
          </text>
        )}
        <g className="route-stage-card">
          <CardGround {...ground} height={card.height} />
          {card.open === card.height ? null : <CardGround {...ground} height={card.open} className="vx-near" />}
          <path d={tile(x - 4, middle - 12, 24, 24, 6)} fill={style.line} />
          <CategoryIcon category={step.category} cx={x + 8} cy={middle} size={15} colour="var(--color-surface)" />
          <text x={x + 28} y={middle + 4.5} fill={style.ink} fontSize={LABEL.meta} fontWeight={600}>
            {text.category}
          </text>
          {text.start === undefined ? null : (
            <text x={right} y={middle + 4.5} fill={style.ink} fontSize={LABEL.meta} textAnchor="end">
              {text.start}
            </text>
          )}
          <text className="route-station-name" fill={ink} fontSize={LABEL.size} fontWeight={650}>
            {node.lines.map((line, i) => (
              <tspan key={i} x={x} y={first + i * LABEL.line}>
                {line}
              </tspan>
            ))}
          </text>
          <text x={x} y={foot} fill={quiet} fontSize={14} fontWeight={500}>
            {text.duration}
          </text>
          {text.state === undefined ? null : (
            <text x={right} y={foot} fill={style.ink} fontSize={14} fontWeight={650} textAnchor="end">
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
        <text className="vx-steady-text vx-field-text" x={station.x + node.stretch / 2} y={station.y - 18} fill={ink} fontSize={15} fontWeight={650} textAnchor="middle">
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
  const style = CATEGORY_STYLE[node.step.category]
  const percent = (value: number) => `${Math.round((value / extent) * 10000) / 100}%`
  const top = node.y - node.height / 2
  const size = Math.min(16, node.height - 8)
  const icon = size >= 8 && share >= 0.026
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
          y={top + 2}
          width={percent(node.width)}
          height={node.height - 4}
          fill="none"
          stroke={selected ? 'var(--color-ink-900)' : hollow ? style.ink : 'var(--color-surface)'}
          strokeWidth={selected ? 3 : 1.5}
          strokeDasharray={selected ? undefined : '4 3'}
        />
      ) : null}
      {icon ? (
        <svg x={percent(node.x)} y={node.y} overflow="visible" className={share >= 0.07 ? undefined : 'hidden lg:block'}>
          <CategoryIcon category={node.step.category} cx={0} cy={0} size={size} colour={hollow || faded ? style.ink : 'var(--color-surface)'} />
        </svg>
      ) : null}
    </g>
  )
}
