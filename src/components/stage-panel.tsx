import Link from 'next/link'

import { StepEdgeKind } from '@/domain/enums'
import type { RouteGraph } from '@/domain/graph/types'
import type { Dictionary } from '@/i18n/dictionaries/en'
import type { PlacedNode } from '@/renderer'

const STEP_LINK =
  'vx-press inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-meta font-medium text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-900 lg:min-h-9'

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={back ? 'rotate-180' : ''}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  )
}

/** One stage back or forward in the road's own order. */
export function StageSteps({
  ordered,
  index,
  hrefs,
  dictionary: t,
}: {
  ordered: readonly PlacedNode[]
  index: number
  hrefs: Readonly<Record<string, string>>
  dictionary: Dictionary
}) {
  const previous = ordered[index - 1]?.step
  const next = ordered[index + 1]?.step
  return (
    <nav
      aria-label={t.route.stagePosition(index + 1, ordered.length)}
      className="-mx-3 flex items-center justify-between"
    >
      {previous === undefined ? (
        <span />
      ) : (
        <Link href={hrefs[previous.id]!} rel="prev" title={previous.label} className={STEP_LINK}>
          <Arrow back />
          {t.route.previousStage}
          <span className="sr-only">: {previous.label}</span>
        </Link>
      )}
      {/* A narrow panel has room for the two links. The number is also in the panel's title. */}
      <span className="hidden text-meta whitespace-nowrap text-ink-500 @sm:inline">
        {t.route.stagePosition(index + 1, ordered.length)}
      </span>
      {next === undefined ? (
        <span />
      ) : (
        <Link href={hrefs[next.id]!} rel="next" title={next.label} className={STEP_LINK}>
          {t.route.nextStage}
          <span className="sr-only">: {next.label}</span>
          <Arrow />
        </Link>
      )}
    </nav>
  )
}

/** The stages this one is joined to, so a reader can walk the road from inside the panel. */
export function StageConnections({
  graph,
  stepId,
  ordered,
  hrefs,
  dictionary: t,
}: {
  graph: RouteGraph
  stepId: string
  ordered: readonly PlacedNode[]
  hrefs: Readonly<Record<string, string>>
  dictionary: Dictionary
}) {
  const place = new Map(ordered.map((node) => [node.step.id, node]))
  const live = graph.edges.filter((edge) => !edge.archived)
  const condition = (kind: StepEdgeKind) =>
    kind === StepEdgeKind.alternative
      ? t.route.routeRelationships.alternative
      : kind === StepEdgeKind.optional_branch
        ? t.route.routeRelationships.optional
        : null
  const rows = [
    {
      label: t.route.comesAfter,
      links: live
        .filter((edge) => edge.toStepId === stepId)
        .map((edge) => ({ node: place.get(edge.fromStepId), condition: null })),
    },
    {
      label: t.route.leadsTo,
      links: live
        .filter((edge) => edge.fromStepId === stepId)
        .map((edge) => ({ node: place.get(edge.toStepId), condition: condition(edge.kind) })),
    },
  ]
    .map((row) => ({
      label: row.label,
      links: row.links
        .flatMap(({ node, condition: note }) => (node === undefined ? [] : [{ node, note }]))
        .sort((a, b) => a.node.ordinal - b.node.ordinal),
    }))
    .filter((row) => row.links.length > 0)
  if (rows.length === 0) return null

  return (
    <dl className="space-y-1 border-y border-hairline py-2 text-meta">
      {rows.map((row) => (
        <div key={row.label} className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-3">
          <dt className="py-3 text-ink-500 lg:py-1.5">{row.label}</dt>
          <dd>
            {row.links.map(({ node, note }) => (
              <Link
                key={node.step.id}
                href={hrefs[node.step.id]!}
                className="-mx-2 flex min-h-11 flex-wrap items-center gap-x-2 rounded-control px-2 py-1.5 text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-900 lg:min-h-9"
              >
                <span className="underline decoration-hairline underline-offset-2">
                  {node.ordinal}. {node.step.label}
                </span>
                {note === null ? null : <span className="text-ink-500">{note}</span>}
              </Link>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
