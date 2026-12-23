import { useId } from 'react'

import { JourneyStepStatus, type StepCategory } from '@/domain/enums'
import type { RouteGraph } from '@/domain/graph/types'

import { layout, RIBBON_NARROW, ROAD, ROAD_NARROW, type Density, type PlacedNode } from './layout'
import {
  RibbonSegment,
  lengthId,
  RoadBed,
  RoadGlint,
  RoadLengths,
  RoadLight,
  RoadLine,
  StageStretch,
  Station,
} from './primitives'

/**
 * The route visuals. The road and the ribbon are the same graph through the same layout pass,
 * so they always hold the same stages in the same order (invariant 25). Everything here is
 * server-rendered SVG with no script.
 */

/** What to mark on a route. The graph itself never changes to say any of this. */
export interface RouteAnnotations {
  readonly addedStepIds?: readonly string[]
  readonly changedStepIds?: readonly string[]
  /** Supplied only by the owner-scoped Journey page; never part of the public graph. */
  readonly progressByStep?: Readonly<Record<string, JourneyStepStatus>>
  /** Stages that have left the route but are still in the graph being drawn. */
  readonly archivedStepIds?: readonly string[]
  readonly disruptedStepIds?: readonly string[]
  /** A previous version, drawn in grey beneath this one (FR-77). */
  readonly shadow?: RouteGraph
}

/** Every word the renderer draws. It holds none of its own. */
export interface RouteVisualStrings {
  readonly categories: Record<StepCategory, string>
  readonly added: string
  readonly archived: string
  readonly disrupted: string
  readonly changed: string
  readonly previous: string
  readonly selected: string
  readonly openStep: string
  readonly timingUnknown: string
  readonly relationships: {
    readonly alternative: string
    readonly optional: string
    readonly parallel: string
  }
  readonly progress: Readonly<Record<JourneyStepStatus, string>>
  readonly duration: (days: number, longest?: number | null) => string
  readonly startsAfter: (days: number) => string
  /** Accessible description of the whole visual, e.g. "Route with 8 steps". */
  readonly summary: (stepCount: number) => string
}

export interface RouteVisualProps {
  readonly graph: RouteGraph
  readonly strings: RouteVisualStrings
  readonly annotations?: RouteAnnotations
  readonly className?: string
  readonly selectedStepId?: string
  readonly stepHrefs?: Readonly<Record<string, string>>
}

const FONT = 'var(--font-sans, system-ui), system-ui, sans-serif'

/** The kind of a stage in words. A contributor's own kind has its own words. */
const kindWord = ({ step }: PlacedNode, strings: RouteVisualStrings): string =>
  step.own?.name ?? strings.categories[step.category]

/** "3. Apply for a visa — Visa — Choose one", the name of a stage everywhere it is not drawn. */
function stageName(node: PlacedNode, strings: RouteVisualStrings): string {
  const name = `${node.ordinal}. ${node.step.label} — ${kindWord(node, strings)}`
  return node.relationship === undefined
    ? name
    : `${name} — ${strings.relationships[node.relationship]}`
}

function stateOf(
  id: string,
  annotations: RouteAnnotations,
  strings: RouteVisualStrings,
): string | undefined {
  if (annotations.archivedStepIds?.includes(id)) return strings.archived
  if (annotations.addedStepIds?.includes(id)) return strings.added
  if (annotations.changedStepIds?.includes(id)) return strings.changed
  const progress = annotations.progressByStep?.[id]
  return progress === undefined ? undefined : strings.progress[progress]
}

export function Road({
  graph,
  strings,
  annotations = {},
  className = '',
  selectedStepId,
  stepHrefs,
  density: base = ROAD,
  details,
}: RouteVisualProps & {
  density?: Density
  /** Up to two short facts per stage. They appear when a reader zooms in. */
  details?: ReadonlyMap<string, readonly string[]>
}) {
  const density = details === undefined ? base : { ...base, details: 2 }
  const frame = layout(graph, density)
  const shadow = annotations.shadow === undefined ? null : layout(annotations.shadow, density)
  const width = Math.max(frame.width, shadow?.width ?? 0)
  const height = Math.max(frame.height, shadow?.height ?? 0)
  const across = density.flow === 'across'
  const scope = useId()
  const progress = annotations.progressByStep
  const arms = new Map(frame.edges.map((placed) => [placed.edge.toStepId, placed.arm]))
  const arm = (node: PlacedNode) => {
    const into = frame.edges.filter((placed) => placed.edge.toStepId === node.step.id)
    return into.length === 1 ? arms.get(node.step.id) : undefined
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role={stepHrefs === undefined ? 'img' : 'group'}
      data-route-visual="road"
      aria-label={
        stepHrefs === undefined
          ? `${strings.summary(frame.order.length)}. ${frame.nodes.map((node) => stageName(node, strings)).join('; ')}`
          : strings.summary(frame.order.length)
      }
      // The road across keeps its true size and its field scrolls. The road down fits its column.
      className={`${across ? 'max-w-none' : 'h-auto w-full'} ${className}`}
      {...(across ? { width, height } : { style: { maxWidth: width * 1.3 } })}
      fontFamily={FONT}
    >
      {shadow === null ? null : (
        <g aria-hidden="true" data-route-layer="previous">
          <title>{strings.previous}</title>
          <RoadLengths edges={shadow.edges} nodes={shadow.nodes} scope={`${scope}-was`} />
          {shadow.edges.map((placed) => (
            <RoadLine
              key={placed.edge.id}
              href={`#${lengthId(`${scope}-was`, placed.edge.id)}`}
              colour="var(--color-shadow-route)"
              arm={placed.arm}
              density={density}
            />
          ))}
          {shadow.nodes.map((node) => (
            <circle
              key={node.step.id}
              cx={node.station.x}
              cy={node.station.y}
              r={10}
              fill="var(--color-shadow-route)"
            />
          ))}
        </g>
      )}

      <RoadLight density={density} />
      <RoadLengths edges={frame.edges} nodes={frame.nodes} scope={scope} />
      <RoadBed edges={frame.edges} density={density} scope={scope} />
      <g aria-hidden="true">
        {frame.nodes.map((node) => (
          <StageStretch
            key={node.step.id}
            node={node}
            density={density}
            scope={scope}
            arm={arm(node)}
            faded={progress !== undefined && progress[node.step.id] !== JourneyStepStatus.completed}
          />
        ))}
      </g>
      <RoadGlint scope={scope} density={density} />

      {/* Follow the road: the stretch between two stages opens the one it leads to. A second way
          in for a pointer, so it stays out of the tab order and the accessibility tree. */}
      {stepHrefs === undefined ? null : (
        <g aria-hidden="true">
          {frame.edges.map((placed) => {
            const href = stepHrefs[placed.edge.toStepId]
            const to = frame.nodes.find((node) => node.step.id === placed.edge.toStepId)
            return href === undefined || to === undefined ? null : (
              <a key={placed.edge.id} href={href} tabIndex={-1} className="route-road-link">
                <title>{`${to.ordinal}. ${to.step.label}`}</title>
                <use
                  href={`#${lengthId(scope, placed.edge.id)}`}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={24}
                  pointerEvents="stroke"
                />
              </a>
            )
          })}
        </g>
      )}

      {frame.nodes.map((node) => {
        const id = node.step.id
        const { typicalDurationDays: days, earliestStartOffsetDays: offset } = node.step
        const duration = days === null ? strings.timingUnknown : strings.duration(days, node.step.longestDurationDays)
        const start = offset === null ? undefined : strings.startsAfter(offset)
        const selected = selectedStepId === id
        const state = stateOf(id, annotations, strings)
        const href = stepHrefs?.[id]
        const station = (
          <Station
            key={id}
            node={
              annotations.archivedStepIds?.includes(id)
                ? { ...node, step: { ...node.step, archived: true } }
                : node
            }
            density={density}
            completed={progress?.[id] === JourneyStepStatus.completed}
            selected={selected}
            disrupted={annotations.disruptedStepIds?.includes(id) ? strings.disrupted : undefined}
            text={{
              category: kindWord(node, strings),
              duration,
              start,
              state,
              details: details?.get(id)?.slice(0, 2) ?? [],
              caption:
                node.captioned && node.relationship
                  ? strings.relationships[node.relationship]
                  : undefined,
            }}
          />
        )
        return href === undefined ? (
          station
        ) : (
          <a
            key={id}
            // Only the road down has these: closing a stage on a phone returns to its place.
            id={across ? undefined : `stage-${id}`}
            href={href}
            className="route-station-link"
            aria-current={selected ? 'step' : undefined}
            aria-label={[
              `${strings.openStep}: ${stageName(node, strings)}`,
              duration,
              start,
              state,
              selected ? strings.selected : undefined,
            ]
              .filter((part) => part !== undefined)
              .join(' — ')}
          >
            {station}
          </a>
        )
      })}
    </svg>
  )
}

/**
 * The whole route as one band, true to time. `scaleDays` gives several ribbons one time axis,
 * so a route that takes twice as long is drawn twice as long.
 */
export function Ribbon({
  graph,
  strings,
  annotations = {},
  className = '',
  selectedStepId,
  stepHrefs,
  scaleDays,
}: RouteVisualProps & { scaleDays?: number }) {
  const frame = layout(graph, RIBBON_NARROW, scaleDays)
  const marked = new Set([
    ...(annotations.addedStepIds ?? []),
    ...(annotations.changedStepIds ?? []),
    ...(annotations.disruptedStepIds ?? []),
  ])
  const progress = annotations.progressByStep
  /** Where this route ends on the shared axis. The band itself stops there. */
  const extent = Math.max(1, ...frame.nodes.map((node) => node.x + node.width / 2))
  return (
    <div
      className={`vx-ribbon overflow-hidden rounded-control ${className}`}
      style={{ width: `${Math.round((extent / frame.width) * 10000) / 100}%` }}
    >
      <svg
        width="100%"
        height={frame.height}
        role={stepHrefs === undefined ? 'img' : 'group'}
        data-route-visual="ribbon"
        aria-label={`${strings.summary(frame.order.length)}. ${frame.nodes.map((node) => stageName(node, strings)).join('; ')}`}
        className="block"
      >
        {/* Shows through wherever nothing is under way. */}
        <rect className="vx-ribbon-ground" width="100%" height={frame.height} fill="var(--color-hairline)" />
        {frame.nodes.map((node) => {
          const id = node.step.id
          const state = stateOf(id, annotations, strings)
          const segment = (
            <RibbonSegment
              key={id}
              node={node}
              extent={extent}
              share={node.width / frame.width}
              name={
                state === undefined
                  ? stageName(node, strings)
                  : `${stageName(node, strings)} (${state})`
              }
              hollow={
                node.step.typicalDurationDays === null ||
                (annotations.archivedStepIds?.includes(id) ?? false)
              }
              marked={marked.has(id)}
              selected={selectedStepId === id}
              faded={progress !== undefined && progress[id] !== JourneyStepStatus.completed}
            />
          )
          const href = stepHrefs?.[id]
          // The road offers the same links to a keyboard, by name. This is the pointer's shortcut.
          return href === undefined ? (
            segment
          ) : (
            <a key={id} href={href} tabIndex={-1} className="route-segment-link">
              {segment}
            </a>
          )
        })}
      </svg>
    </div>
  )
}

/** The road across where there is room to look along it, and down the page on a phone. */
export function ResponsiveRoad(
  props: RouteVisualProps & { details?: ReadonlyMap<string, readonly string[]> },
) {
  const { details, ...rest } = props
  return (
    <>
      <div className="flex w-full justify-center px-2 md:hidden">
        <Road {...rest} density={ROAD_NARROW} />
      </div>
      <div className="hidden md:block">
        <Road {...rest} details={details} density={ROAD} />
      </div>
    </>
  )
}
