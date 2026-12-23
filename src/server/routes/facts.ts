import { FieldApplicability, FieldCategory } from '@/domain/enums'
import { fieldGroup, fieldSignals, type FieldGroupId } from '@/domain/trust'
import { prisma } from '@/server/db/client'

/** Categories short enough to say something in a few words, most useful first. */
const FACT_ORDER: readonly FieldCategory[] = [
  FieldCategory.cost,
  FieldCategory.deadline,
  FieldCategory.duration,
  FieldCategory.document,
  FieldCategory.requirement,
]

export interface OfficialFact {
  readonly category: FieldCategory
  readonly value: string
}

export interface RouteFacts {
  /** Live fields per group, across the stages on the road. */
  readonly byGroup: Readonly<Record<FieldGroupId, number>>
  /** Official fields per stage. */
  readonly officialByStep: ReadonlyMap<string, number>
  /** Up to two official facts per stage that hold for every reader of the route. */
  readonly officialFacts: ReadonlyMap<string, readonly OfficialFact[]>
}

/**
 * What the map and the table say about each stage without opening it.
 *
 * A fact is only repeated here when it needs no caution beside it: official, unchallenged, in
 * force, and not limited to one university, programme, intake or channel. Everything else stays
 * in the panel, where its caution is shown with it.
 */
export async function getRouteFacts(routeId: string, now: Date = new Date()): Promise<RouteFacts> {
  const fields = await prisma.field.findMany({
    where: { archivedAt: null, step: { routeId, archivedAt: null } },
    select: {
      stepId: true,
      category: true,
      quarantinedAt: true,
      lastConfirmedAt: true,
      reviewDueAt: true,
      currentRevision: {
        select: {
          valueText: true,
          sourceClass: true,
          applicability: true,
          effectiveFrom: true,
          expiresAt: true,
        },
      },
      revisions: { select: { previousRevisionId: true } },
      _count: { select: { challenges: { where: { resolvedAt: null } } } },
    },
    orderBy: { createdAt: 'asc' },
  })

  const byGroup: Record<FieldGroupId, number> = {
    group_disputed: 0,
    group_official: 0,
    group_community: 0,
  }
  const officialByStep = new Map<string, number>()
  const candidates = new Map<string, OfficialFact[]>()

  for (const field of fields) {
    const current = field.currentRevision
    if (current === null) continue
    const group = fieldGroup(current.sourceClass)
    byGroup[group] += 1
    if (group !== 'group_official') continue
    officialByStep.set(field.stepId, (officialByStep.get(field.stepId) ?? 0) + 1)

    if (!FACT_ORDER.includes(field.category)) continue
    const parents = field.revisions.flatMap((r) => r.previousRevisionId ?? [])
    const cautions = fieldSignals(
      {
        sourceClass: current.sourceClass,
        applicability: current.applicability.filter(
          (scope) => scope !== FieldApplicability.origin_specific,
        ),
        lastConfirmedAt: field.lastConfirmedAt,
        reviewDueAt: field.reviewDueAt,
        effectiveFrom: current.effectiveFrom,
        expiresAt: current.expiresAt,
        revisionCount: field.revisions.length,
        lastRevisedAt: null,
        hasForkedHistory: new Set(parents).size !== parents.length,
        openChallengeCount: field._count.challenges,
        quarantined: field.quarantinedAt !== null,
      },
      now,
    ).filter((signal) => signal.weight === 'caution' || signal.id === 'review_due')
    if (cautions.length > 0 || current.applicability.length === 0) continue
    // Contributors mark an open point inside the text with this word. A short extract would lose it.
    if (/unverified/i.test(current.valueText)) continue

    candidates.set(field.stepId, [
      ...(candidates.get(field.stepId) ?? []),
      { category: field.category, value: current.valueText },
    ])
  }

  const officialFacts = new Map(
    [...candidates].map(([stepId, facts]) => [
      stepId,
      facts
        .sort((a, b) => FACT_ORDER.indexOf(a.category) - FACT_ORDER.indexOf(b.category))
        .slice(0, 2),
    ]),
  )
  return { byGroup, officialByStep, officialFacts }
}
