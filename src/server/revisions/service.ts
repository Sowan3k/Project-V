import type { Prisma } from '@prisma/client'

import type {
  ChallengeReason as ChallengeReasonT,
  FieldApplicability as FieldApplicabilityT,
  FieldCategory as FieldCategoryT,
  RouteLifecycleState as RouteLifecycleStateT,
  RouteMechanism as RouteMechanismT,
  SourceClass as SourceClassT,
  StepCategory as StepCategoryT,
  StepEdgeKind as StepEdgeKindT,
  StudyLevel as StudyLevelT,
} from '@/domain/enums'
import { FieldCategory, RouteMechanism, StepCategory, StepEdgeKind, StudyLevel } from '@/domain/enums'
import { joinStages, opensWithChoice, type StageFit } from '@/domain/graph/compose'
import type { StepContent } from '@/domain/graph/content'
import type { OwnKind } from '@/domain/graph/types'
import { assertNoGraphCorruption } from '@/domain/graph/validate'
import { prisma } from '@/server/db/client'
import { runInRevisionWrite } from '@/server/write-guard'

/**
 * The revision write engine — Phase 3.
 *
 * Every change to shared route knowledge happens here and nowhere else. Not by agreement:
 * an ESLint boundary stops other code importing the Prisma client, a runtime guard refuses
 * writes made outside this module's context, and database triggers refuse UPDATE and DELETE
 * on revision tables.
 *
 * Three rules hold for every function below:
 *
 *   1. **Append, never overwrite.** A correction creates a new revision; the previous one
 *      stays readable with its author, timestamp and reason (FR-20, BR-03, invariant 2).
 *   2. **One transaction.** The revision row and the current-state pointer move together,
 *      so there is no window in which a route points at a revision that does not exist, or
 *      a revision exists that nothing points at.
 *   3. **Concurrency preserves both.** `basedOnRevisionId` records what the author was
 *      looking at. Two contributors editing the same value produce two revisions sharing a
 *      parent — a fork, kept and detectable, never a silent last-write-wins (invariant 15).
 *
 * Archiving is the only removal. Nothing here deletes.
 */

export interface Actor {
  /** Null only for system and seed writes, which must say so explicitly. */
  readonly id: string | null
  readonly system?: boolean
}

export interface Change {
  readonly actor: Actor
  /** Why this change is being made, in the contributor's words. */
  readonly reason?: string | null
}

/** A structural change that would produce a graph the renderer and diff cannot describe. */
export class GraphInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GraphInputError'
  }
}

export class RevisionConflictError extends Error {
  constructor(
    message: string,
    readonly currentRevisionId: string | null,
    readonly basedOnRevisionId: string | null,
  ) {
    super(message)
    this.name = 'RevisionConflictError'
  }
}

type Tx = Prisma.TransactionClient

/**
 * The transaction handle, exported so a caller can join one rather than open a second.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────────
 * **Why this is exported at all** — audit F4.
 *
 * Some writes to a revisioned model are only half a decision. A lifecycle transition changes
 * `Route.lifecycleState` *and* records a `RouteLifecycleEvent` saying who moved it and on
 * what evidence; a merge sets a pointer *and* records the merge. Those pairs were two
 * transactions, so a failure between them left the visible state changed with no record of
 * why — which is the one failure the event table exists to prevent.
 *
 * The tempting fix is to let `src/server/lifecycle` open its own transaction and write both.
 * That would break the Phase 3 boundary: only this module may write a revisioned model, and
 * the boundary is what makes "every change to shared knowledge appends a revision" a property
 * rather than a habit.
 *
 * So the boundary bends the other way. The revision service still owns the transaction and
 * still performs the revisioned write; a caller may hand it further work to do *inside* that
 * transaction. The caller never gets a client of its own — the ESLint boundary, the runtime
 * write guard and the database triggers all still apply to whatever it does with this handle,
 * so a caller that tried to smuggle a revisioned write through it would be refused exactly as
 * before.
 */
export type RevisionTransaction = Tx

/**
 * Extra work to commit with a revisioned write, or fail with it.
 *
 * Non-revisioned rows only — a `RouteLifecycleEvent`, a `Report` outcome. Anything revisioned
 * belongs in a function of this module's own.
 */
export type WithinRevisionWrite = (tx: RevisionTransaction) => Promise<void>

/**
 * Runs a unit of work inside the sanctioned write context and one database transaction.
 *
 * Both matter and for different reasons: the context is what the runtime guard checks, and
 * the transaction is what keeps a revision and its pointer from separating.
 */
/**
 * Transaction budget.
 *
 * Prisma's defaults are 2s to acquire a connection and 5s to finish. Both are too tight
 * here, and the stress test proved it: writes to one field serialise on that row's lock, so
 * a queue of contributors each wait for the ones ahead. Against a remote database the fifth
 * in line exceeded 5s and Prisma aborted its transaction — a lost contribution, which is
 * exactly what this engine exists to prevent.
 *
 * These are deliberately generous rather than tuned. Contention on a single field is rare;
 * quietly dropping someone's correction when it happens is not an acceptable trade.
 */
const TRANSACTION_TIMEOUT_MS = 20_000
const TRANSACTION_MAX_WAIT_MS = 10_000

function write<T>(change: Change, work: (tx: Tx) => Promise<T>): Promise<T> {
  return runInRevisionWrite(
    {
      actorId: change.actor.id,
      reason: change.reason ?? null,
      system: change.actor.system ?? false,
    },
    () =>
      prisma.$transaction((tx) => work(tx as Tx), {
        timeout: TRANSACTION_TIMEOUT_MS,
        maxWait: TRANSACTION_MAX_WAIT_MS,
      }),
  )
}

const attribution = (change: Change) => ({
  authorId: change.actor.id,
  reason: change.reason ?? null,
})

/**
 * Takes the row lock before anything else in the transaction.
 *
 * Found by the concurrency integration test, which deadlocked: inserting a revision takes a
 * share lock on the parent row for the foreign-key check, and moving the current pointer
 * then needs an exclusive lock on that same row. Two contributors revising the same field at
 * the same moment each held what the other needed — Postgres killed one transaction, and a
 * contribution was lost.
 *
 * Locking the parent row first makes both transactions queue on the same resource in the
 * same order, so the second simply waits and then proceeds. Both contributions land, which
 * is the entire promise of this engine (invariant 2).
 *
 * The lock is per row, so edits to different fields still run in parallel. Table names are
 * literals in the tagged template — never interpolated — so there is no injection surface.
 */
async function lockField(tx: Tx, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "fields" WHERE id = ${id} FOR UPDATE`
}
async function lockStep(tx: Tx, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "steps" WHERE id = ${id} FOR UPDATE`
}
async function lockEdge(tx: Tx, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "step_edges" WHERE id = ${id} FOR UPDATE`
}
async function lockRoute(tx: Tx, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "routes" WHERE id = ${id} FOR UPDATE`
}

/**
 * Refuses to leave a route's graph malformed — Phase 12E.
 *
 * ═════════════════════════════════════════════════════════════════════════════════════════
 * **This is the gate `src/domain/graph/validate.ts` always claimed to be and never was.**
 *
 * The validator has existed since Phase 2, is thoroughly unit-tested, and its own comment
 * said Phase 3 made it "the only door". Nothing outside the tests ever called it. That did
 * not bite for ten phases because the only way to create an edge was "connect this new step
 * after that existing one", and a brand-new step cannot close a cycle.
 *
 * Phase 12E changes that: a contributor can now connect two steps that already exist, so
 * A→B→C→A is two ordinary clicks apart. A cycle is not a cosmetic problem — `rankSteps` and
 * `buildTimeline` assume a DAG, the shadow diff assumes one, and the renderer lays out from
 * ranks. And because this ledger is append-only, a bad edge cannot be deleted afterwards:
 * it would be archived, leaving the malformed shape permanently in the history.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────────
 * **It validates the OUTCOME, inside the transaction.**
 *
 * Not the arguments. Checking intent means enumerating every way a write could go wrong and
 * missing one; checking the resulting graph means there is no combination of arguments that
 * produces a malformed route without this seeing it. It runs inside the same transaction as
 * the write, so throwing rolls the write back and nothing partial survives.
 *
 * **It refuses corruption only.** A step connected to nothing, a step unreachable from the
 * start, a route with no start, a rejoin that nothing diverged into — all of those are the
 * ordinary state of a road halfway through being built, and all are repaired by adding the
 * next connection. Refusing them would force a contributor to build a route in one exact
 * order. They are surfaced to the contributor instead (see `incompletenessViolations`).
 *
 * The cost is one small read per structural write. Field writes — which are the overwhelming
 * majority — do not touch the graph and do not pay it.
 */
async function assertGraphStillSound(tx: Tx, routeId: string): Promise<void> {
  const [steps, edges] = await Promise.all([
    tx.step.findMany({
      where: { routeId },
      select: {
        id: true,
        archivedAt: true,
        currentRevision: {
          select: {
            label: true,
            category: true,
            earliestStartOffsetDays: true,
            typicalDurationDays: true,
          },
        },
      },
    }),
    tx.stepEdge.findMany({
      where: { routeId },
      select: {
        id: true,
        fromStepId: true,
        toStepId: true,
        archivedAt: true,
        currentRevision: { select: { kind: true } },
      },
    }),
  ])

  assertNoGraphCorruption({
    steps: steps.map((step) => ({
      id: step.id,
      label: step.currentRevision?.label ?? '',
      category: step.currentRevision?.category ?? StepCategory.documents_preparation,
      archived: step.archivedAt !== null,
      earliestStartOffsetDays: step.currentRevision?.earliestStartOffsetDays ?? null,
      typicalDurationDays: step.currentRevision?.typicalDurationDays ?? null,
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      fromStepId: edge.fromStepId,
      toStepId: edge.toStepId,
      kind: edge.currentRevision?.kind ?? StepEdgeKind.sequential,
      archived: edge.archivedAt !== null,
    })),
  })
}

/** The route a step belongs to. Needed to validate after a write that names only the step. */
async function routeIdOfStep(tx: Tx, stepId: string): Promise<string> {
  const step = await tx.step.findUniqueOrThrow({ where: { id: stepId }, select: { routeId: true } })
  return step.routeId
}

/** The route an edge belongs to. */
async function routeIdOfEdge(tx: Tx, edgeId: string): Promise<string> {
  const edge = await tx.stepEdge.findUniqueOrThrow({
    where: { id: edgeId },
    select: { routeId: true },
  })
  return edge.routeId
}

// ── Route ────────────────────────────────────────────────────────────────────

/** One connection and its first revision. The caller checks the graph afterwards. */
async function connect(
  tx: Tx,
  change: Change,
  routeId: string,
  fromStepId: string,
  toStepId: string,
  kind: StepEdgeKindT,
): Promise<string> {
  const edge = await tx.stepEdge.create({ data: { routeId, fromStepId, toStepId } })
  const revision = await tx.stepEdgeRevision.create({
    data: { stepEdgeId: edge.id, kind, ...attribution(change) },
  })
  await tx.stepEdge.update({ where: { id: edge.id }, data: { currentRevisionId: revision.id } })
  return edge.id
}

/**
 * The connections of one step that a reader can follow today. Locked before they are read, so
 * nobody can revise one between the reading and a revision that builds on it.
 */
async function liveEdgesOf(tx: Tx, stepId: string) {
  await tx.$queryRaw`
    SELECT id FROM "step_edges"
    WHERE "fromStepId" = ${stepId} OR "toStepId" = ${stepId}
    ORDER BY id FOR UPDATE`
  const edges = await tx.stepEdge.findMany({
    where: {
      archivedAt: null,
      OR: [{ fromStepId: stepId }, { toStepId: stepId }],
      fromStep: { archivedAt: null },
      toStep: { archivedAt: null },
    },
    select: {
      id: true,
      fromStepId: true,
      toStepId: true,
      currentRevisionId: true,
      currentRevision: { select: { kind: true } },
    },
  })
  const live = edges.map((edge) => ({
    id: edge.id,
    fromStepId: edge.fromStepId,
    toStepId: edge.toStepId,
    revisionId: edge.currentRevisionId,
    kind: edge.currentRevision?.kind ?? StepEdgeKind.sequential,
  }))
  return {
    into: live.filter((edge) => edge.toStepId === stepId),
    out: live.filter((edge) => edge.fromStepId === stepId),
  }
}

export interface CreateRouteInput extends Change {
  readonly slug: string
  readonly originCountry: string
  readonly destinationCountry: string
  readonly studyLevel: StudyLevelT
  /** What an `other` level is. Dropped for any other level. */
  readonly studyLevelName?: string | null
  readonly intake?: string | null
  readonly mechanism?: RouteMechanismT | null
  readonly mechanismName?: string | null
  readonly title: string
  readonly summary?: string | null
  /** Stages in order, joined as each one's `fit` says. Published with the route or not at all. */
  readonly stages?: readonly NewStage[]
}

/** What a contributor says about a stage, in every write that says it. */
export interface StageInput {
  readonly label: string
  readonly category: StepCategoryT
  /** The name, icon and colour of a stage of their own kind. Dropped for the six named kinds. */
  readonly own?: OwnKind | null
  readonly earliestStartOffsetDays?: number | null
  readonly typicalDurationDays?: number | null
  /** The far end of a range. It needs a short end, and has to be longer. */
  readonly longestDurationDays?: number | null
}

function stageColumns(stage: StageInput): StepContent {
  const typical = stage.typicalDurationDays ?? null
  const longest = stage.longestDurationDays ?? null
  if (longest !== null && (typical === null || longest < typical)) {
    throw new GraphInputError('A range of time needs its shorter length first, then its longer one.')
  }
  const own = stage.category === StepCategory.other_stage ? stage.own : null
  return {
    label: stage.label,
    category: stage.category,
    earliestStartOffsetDays: stage.earliestStartOffsetDays ?? null,
    typicalDurationDays: typical,
    longestDurationDays: longest === typical ? null : longest,
    ownKindName: own?.name ?? null,
    ownKindIcon: own?.icon ?? null,
    ownKindTone: own?.tone ?? null,
  }
}

export interface NewStage extends StageInput {
  /** How it sits beside the stages before it. Everyone does it unless this says otherwise. */
  readonly fit?: StageFit
}

/**
 * Creates a route and its first revision, with any stages it starts with.
 *
 * The creator is recorded for attribution but gains no ownership: there is no owner column,
 * and every revise function below is callable by anyone (FR-44, BR-01, D-18, invariant 3).
 * New routes start `experimental` by schema default — they must not look as mature as
 * established ones (FR-74, §18.1).
 */
export async function createRoute(input: CreateRouteInput): Promise<{ routeId: string; revisionId: string }> {
  return write(input, async (tx) => {
    const route = await tx.route.create({
      data: {
        slug: input.slug,
        originCountry: input.originCountry,
        destinationCountry: input.destinationCountry,
        studyLevel: input.studyLevel,
        studyLevelName: input.studyLevel === StudyLevel.other ? (input.studyLevelName ?? null) : null,
        intake: input.intake ?? null,
        mechanism: input.mechanism ?? null,
        mechanismName:
          input.mechanism === RouteMechanism.other_mechanism ? (input.mechanismName ?? null) : null,
        createdById: input.actor.id,
      },
    })

    const revision = await tx.routeRevision.create({
      data: {
        routeId: route.id,
        title: input.title,
        summary: input.summary ?? null,
        ...attribution(input),
      },
    })

    await tx.route.update({ where: { id: route.id }, data: { currentRevisionId: revision.id } })

    const stages = input.stages ?? []
    const fits = stages.map((stage) => stage.fit ?? 'everyone')
    if (opensWithChoice(fits)) {
      throw new GraphInputError('A route has to start with one stage that everyone does.')
    }
    const stepIds: string[] = []
    for (const stage of stages) {
      const step = await tx.step.create({ data: { routeId: route.id } })
      const stepRevision = await tx.stepRevision.create({
        data: {
          stepId: step.id,
          ...stageColumns(stage),
          ...attribution(input),
        },
      })
      await tx.step.update({ where: { id: step.id }, data: { currentRevisionId: stepRevision.id } })
      stepIds.push(step.id)
    }
    for (const join of joinStages(fits)) {
      await connect(tx, input, route.id, stepIds[join.from]!, stepIds[join.to]!, join.kind)
    }
    return { routeId: route.id, revisionId: revision.id }
  })
}

export interface ReviseRouteInput extends Change {
  readonly routeId: string
  readonly title: string
  readonly summary?: string | null
  /** The revision the author was looking at. Omitting it is allowed but loses fork detection. */
  readonly basedOnRevisionId?: string | null
}

export async function reviseRoute(input: ReviseRouteInput): Promise<{ revisionId: string; forked: boolean }> {
  return write(input, async (tx) => {
    await lockRoute(tx, input.routeId)
    const route = await tx.route.findUniqueOrThrow({
      where: { id: input.routeId },
      select: { currentRevisionId: true },
    })
    const basedOn = input.basedOnRevisionId ?? route.currentRevisionId

    const revision = await tx.routeRevision.create({
      data: {
        routeId: input.routeId,
        title: input.title,
        summary: input.summary ?? null,
        previousRevisionId: basedOn,
        ...attribution(input),
      },
    })

    await tx.route.update({ where: { id: input.routeId }, data: { currentRevisionId: revision.id } })
    return { revisionId: revision.id, forked: basedOn !== route.currentRevisionId }
  })
}

// ── Step ─────────────────────────────────────────────────────────────────────

export interface AddStepInput extends Change, StageInput {
  readonly routeId: string
}

export async function addStep(input: AddStepInput): Promise<{ stepId: string; revisionId: string }> {
  return write(input, async (tx) => {
    const step = await tx.step.create({ data: { routeId: input.routeId } })
    const revision = await tx.stepRevision.create({
      data: {
        stepId: step.id,
        ...stageColumns(input),
        ...attribution(input),
      },
    })
    await tx.step.update({ where: { id: step.id }, data: { currentRevisionId: revision.id } })
    return { stepId: step.id, revisionId: revision.id }
  })
}

/**
 * Add a step and, in the same breath and the same transaction, connect it — audit F7.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────────
 * **Why this exists rather than two calls.**
 *
 * `addStepAction` created the step, then created the edge. Two transactions, so a failure
 * between them — a predecessor that had been archived, a forged id, a dropped connection —
 * left a step in the route with no edges at all. That row is a valid graph node and an
 * invisible one: it does not appear on the road, nothing leads to it, and the only way back
 * is a repair nobody has a control for.
 *
 * **`connectAfterStepId` is validated against the route.** A step id from a *different*
 * route satisfies every foreign key — `StepEdge` references `steps` without caring which
 * route they belong to — and would have produced an edge spanning two routes, which the graph
 * validator, the renderer and the shadow diff all assume cannot exist. The check is here
 * because this is where the write happens; the form's dropdown is a convenience, not a rule.
 *
 * A step with no connection is still permitted, deliberately. Somebody adding three stages
 * before wiring them together is contributing normally, and refusing the first two until the
 * third exists would be a worse product than an unconnected node they can see and connect.
 */
export interface AddStepWithConnectionInput extends AddStepInput {
  /** Null or absent adds an unconnected step, which is a legitimate intermediate state. */
  readonly connectAfterStepId?: string | null
  readonly edgeKind?: StepEdgeKindT
  /**
   * `some` puts the step beside the road after the named one. `instead` makes it another way of
   * doing the named one. Both only add connections, except that a plain connection into a stage
   * that now has another way becomes one of a choice.
   */
  readonly fit?: StageFit
}

export async function addStepWithConnection(
  input: AddStepWithConnectionInput,
): Promise<{ stepId: string; revisionId: string; edgeId: string | null }> {
  return write(input, async (tx) => {
    const predecessorId = input.connectAfterStepId?.trim() || null

    if (predecessorId !== null) {
      // Read before writing, so an invalid predecessor costs nothing. Inside the transaction,
      // so a step archived between the check and the write cannot slip through either.
      const predecessor = await tx.step.findUnique({
        where: { id: predecessorId },
        select: { routeId: true, archivedAt: true },
      })
      if (predecessor === null || predecessor.routeId !== input.routeId) {
        throw new GraphInputError(
          'The step this would follow is not part of this route. An edge may only join two ' +
            'steps of the same route (FR-57, invariant 22).',
        )
      }
      if (predecessor.archivedAt !== null) {
        throw new GraphInputError(
          'The step this would follow has been archived. Restore it first, or add this step ' +
            'unconnected and connect it afterwards.',
        )
      }
    }

    const step = await tx.step.create({ data: { routeId: input.routeId } })
    const revision = await tx.stepRevision.create({
      data: {
        stepId: step.id,
        ...stageColumns(input),
        ...attribution(input),
      },
    })
    await tx.step.update({ where: { id: step.id }, data: { currentRevisionId: revision.id } })

    if (predecessorId === null) {
      return { stepId: step.id, revisionId: revision.id, edgeId: null }
    }

    const link = (from: string, to: string, kind: StepEdgeKindT) =>
      connect(tx, input, input.routeId, from, to, kind)
    const fit = input.fit ?? 'everyone'
    let edgeId: string | null = null
    if (fit === 'everyone') {
      edgeId = await link(predecessorId, step.id, input.edgeKind ?? StepEdgeKind.sequential)
    } else {
      const beside = await liveEdgesOf(tx, predecessorId)
      if (fit === 'some') {
        edgeId = await link(predecessorId, step.id, StepEdgeKind.optional_branch)
      } else {
        if (beside.into.length === 0) {
          throw new GraphInputError('The first stage of a route cannot have another way beside it.')
        }
        for (const edge of beside.into) {
          const optional = edge.kind === StepEdgeKind.optional_branch
          const kind = optional ? StepEdgeKind.optional_branch : StepEdgeKind.alternative
          if (edge.kind !== kind) {
            const changed = await tx.stepEdgeRevision.create({
              data: {
                stepEdgeId: edge.id,
                kind,
                previousRevisionId: edge.revisionId,
                ...attribution(input),
              },
            })
            await tx.stepEdge.update({
              where: { id: edge.id },
              data: { currentRevisionId: changed.id },
            })
          }
          edgeId = await link(edge.fromStepId, step.id, kind)
        }
      }
      // Meet the road again wherever the named step does.
      for (const edge of beside.out) {
        if (edge.kind === StepEdgeKind.optional_branch) {
          if (fit === 'instead') await link(step.id, edge.toStepId, edge.kind)
          continue
        }
        const choice = edge.kind === StepEdgeKind.alternative
        await link(step.id, edge.toStepId, choice ? edge.kind : StepEdgeKind.rejoin)
      }
    }

    await assertGraphStillSound(tx, input.routeId)
    return { stepId: step.id, revisionId: revision.id, edgeId }
  })
}

export interface ReviseStepInput extends Change, StageInput {
  readonly stepId: string
  readonly basedOnRevisionId?: string | null
}

export async function reviseStep(input: ReviseStepInput): Promise<{ revisionId: string; forked: boolean }> {
  return write(input, async (tx) => {
    await lockStep(tx, input.stepId)
    const step = await tx.step.findUniqueOrThrow({
      where: { id: input.stepId },
      select: { currentRevisionId: true },
    })
    const basedOn = input.basedOnRevisionId ?? step.currentRevisionId

    const revision = await tx.stepRevision.create({
      data: {
        stepId: input.stepId,
        ...stageColumns(input),
        previousRevisionId: basedOn,
        ...attribution(input),
      },
    })
    await tx.step.update({ where: { id: input.stepId }, data: { currentRevisionId: revision.id } })
    return { revisionId: revision.id, forked: basedOn !== step.currentRevisionId }
  })
}

// ── Edge ─────────────────────────────────────────────────────────────────────

export interface AddEdgeInput extends Change {
  readonly routeId: string
  readonly fromStepId: string
  readonly toStepId: string
  readonly kind: StepEdgeKindT
}

export async function addEdge(input: AddEdgeInput): Promise<{ edgeId: string; revisionId: string }> {
  return write(input, async (tx) => {
    // Both ends must belong to this route. `StepEdge`'s foreign keys reference `steps` without
    // caring which route they are in, so nothing below the application refuses an edge that
    // spans two routes — and such an edge would appear on neither road correctly.
    const [from, to] = await Promise.all([
      tx.step.findUnique({ where: { id: input.fromStepId }, select: { routeId: true } }),
      tx.step.findUnique({ where: { id: input.toStepId }, select: { routeId: true } }),
    ])
    if (from?.routeId !== input.routeId || to?.routeId !== input.routeId) {
      throw new GraphInputError(
        'A connection may only join two steps of the same route (FR-57, invariant 22).',
      )
    }

    const edge = await tx.stepEdge.create({
      data: { routeId: input.routeId, fromStepId: input.fromStepId, toStepId: input.toStepId },
    })
    const revision = await tx.stepEdgeRevision.create({
      data: { stepEdgeId: edge.id, kind: input.kind, ...attribution(input) },
    })
    await tx.stepEdge.update({ where: { id: edge.id }, data: { currentRevisionId: revision.id } })

    // Throws — and rolls this transaction back — if the connection closed a cycle, duplicated
    // an existing one, or looped a step to itself.
    await assertGraphStillSound(tx, input.routeId)
    return { edgeId: edge.id, revisionId: revision.id }
  })
}

export interface ReviseEdgeInput extends Change {
  readonly edgeId: string
  readonly kind: StepEdgeKindT
  readonly basedOnRevisionId?: string | null
}

/** Only the kind is revisable. Repointing an edge is archiving one and adding another. */
export async function reviseEdge(input: ReviseEdgeInput): Promise<{ revisionId: string; forked: boolean }> {
  return write(input, async (tx) => {
    await lockEdge(tx, input.edgeId)
    const edge = await tx.stepEdge.findUniqueOrThrow({
      where: { id: input.edgeId },
      select: { currentRevisionId: true },
    })
    const basedOn = input.basedOnRevisionId ?? edge.currentRevisionId

    const revision = await tx.stepEdgeRevision.create({
      data: {
        stepEdgeId: input.edgeId,
        kind: input.kind,
        previousRevisionId: basedOn,
        ...attribution(input),
      },
    })
    await tx.stepEdge.update({ where: { id: input.edgeId }, data: { currentRevisionId: revision.id } })
    await assertGraphStillSound(tx, await routeIdOfEdge(tx, input.edgeId))
    return { revisionId: revision.id, forked: basedOn !== edge.currentRevisionId }
  })
}

// ── Field ────────────────────────────────────────────────────────────────────

export interface FieldValue {
  /** What `other_information` is about. Dropped for every named category. */
  readonly ownName?: string | null
  readonly valueText: string
  readonly valueAmount?: Prisma.Decimal | number | null
  readonly valueCurrency?: string | null
  readonly valueDate?: Date | null
  readonly valueDurationDays?: number | null
  readonly sourceClass: SourceClassT
  /**
   * How widely this claim applies (FR-81, D-47). A set, because a claim can vary along more
   * than one dimension — programme AND intake is a real case, not a hypothetical.
   *
   * Optional, and omitting it means "not stated" rather than "applies everywhere". Forcing a
   * contributor to classify a scope they are unsure of would produce confident wrong answers.
   */
  readonly applicability?: readonly FieldApplicabilityT[]
  readonly sourceUrl?: string | null
  readonly sourceNote?: string | null
  readonly effectiveFrom?: Date | null
  readonly expiresAt?: Date | null
}

export interface AddFieldInput extends Change, FieldValue {
  readonly stepId: string
  readonly category: FieldCategoryT
}

const valueColumns = (v: FieldValue, category: FieldCategoryT) => ({
  ownKindName: category === FieldCategory.other_information ? (v.ownName ?? null) : null,
  valueText: v.valueText,
  valueAmount: v.valueAmount ?? null,
  valueCurrency: v.valueCurrency ?? null,
  valueDate: v.valueDate ?? null,
  valueDurationDays: v.valueDurationDays ?? null,
  sourceClass: v.sourceClass,
  applicability: [...(v.applicability ?? [])],
  sourceUrl: v.sourceUrl ?? null,
  sourceNote: v.sourceNote ?? null,
  effectiveFrom: v.effectiveFrom ?? null,
  expiresAt: v.expiresAt ?? null,
})

export async function addField(input: AddFieldInput): Promise<{ fieldId: string; revisionId: string }> {
  return write(input, async (tx) => {
    const field = await tx.field.create({
      data: { stepId: input.stepId, category: input.category },
    })
    const revision = await tx.fieldRevision.create({
      data: { fieldId: field.id, ...valueColumns(input, input.category), ...attribution(input) },
    })
    await tx.field.update({ where: { id: field.id }, data: { currentRevisionId: revision.id } })
    return { fieldId: field.id, revisionId: revision.id }
  })
}

export interface ReviseFieldInput extends Change, FieldValue {
  readonly fieldId: string
  /**
   * The revision the contributor was correcting.
   *
   * When it is not the field's current revision, somebody else revised in the meantime and
   * this is a fork. Both revisions are kept — the caller is told, and the community decides
   * (FR-70, invariant 15). Nothing is silently discarded either way.
   */
  readonly basedOnRevisionId?: string | null
}

export interface ReviseFieldResult {
  readonly revisionId: string
  readonly previousRevisionId: string | null
  /** True when another revision landed on the same parent first. */
  readonly forked: boolean
}

export async function reviseField(input: ReviseFieldInput): Promise<ReviseFieldResult> {
  return write(input, async (tx) => {
    await lockField(tx, input.fieldId)
    const field = await tx.field.findUniqueOrThrow({
      where: { id: input.fieldId },
      select: { currentRevisionId: true, archivedAt: true, category: true },
    })
    if (field.archivedAt !== null) {
      throw new RevisionConflictError(
        'this field is archived; restore it before revising',
        field.currentRevisionId,
        input.basedOnRevisionId ?? null,
      )
    }

    const basedOn = input.basedOnRevisionId ?? field.currentRevisionId

    const revision = await tx.fieldRevision.create({
      data: {
        fieldId: input.fieldId,
        previousRevisionId: basedOn,
        ...valueColumns(input, field.category),
        ...attribution(input),
      },
    })

    // The pointer moves to the newest revision. "Current" is not a claim of correctness —
    // a forked field renders as contested, and the community resolves it (FR-53, FR-70).
    await tx.field.update({ where: { id: input.fieldId }, data: { currentRevisionId: revision.id } })

    /**
     * A revision answers the open challenges on this field — Phase 8, FR-18, FR-49.
     *
     * This is the whole resolution mechanism, and it is deliberately not a moderator. A
     * challenge says "this may be wrong"; the answer to that is somebody changing the value,
     * so the revision that changes it is what closes the challenge. Both rows survive: the
     * challenge keeps its reason and author, and now points at the revision that addressed
     * it, so the disagreement stays readable rather than disappearing (§17.5).
     *
     * A *confirmation* deliberately does not do this. Somebody vouching that a field is fine
     * is a competing signal, not an answer, and letting it clear a challenge is exactly how
     * a dispute gets buried under reassurance (FR-70).
     */
    await tx.challenge.updateMany({
      where: { fieldId: input.fieldId, resolvedAt: null },
      data: { resolvedAt: new Date(), resolvedByRevisionId: revision.id },
    })

    return {
      revisionId: revision.id,
      previousRevisionId: basedOn,
      forked: basedOn !== field.currentRevisionId,
    }
  })
}

/**
 * CONFIRM — records that a field is still accurate (FR-17, FR-55, §16.3).
 *
 * Confirming is not editing: no value changed, so **no revision is created** (§39.4). What it
 * writes is a `Confirmation` row plus the field's freshness date.
 *
 * The row matters as much as the date. A timestamp alone cannot distinguish fifty people
 * agreeing from one person clicking fifty times, and a confirmation count that cannot tell
 * those apart is not a signal (invariant 14, BR-32). One row per person per field, refreshed
 * when they confirm again.
 *
 * Note what this does **not** do: it does not resolve an open challenge. See `reviseField`.
 */
export async function confirmField(
  input: Change & { fieldId: string; reviewDueAt?: Date | null },
): Promise<void> {
  await write(input, async (tx) => {
    const now = new Date()

    if (input.actor.id === null) {
      // A seed or system confirmation. Nobody vouched for it, so no row is written — a
      // confirmation count must never include the platform confirming its own content.
      await tx.field.update({
        where: { id: input.fieldId },
        data: { lastConfirmedAt: now, reviewDueAt: input.reviewDueAt ?? null },
      })
      return
    }

    /*
     * **You cannot vouch for your own work.**
     *
     * The cheapest attack in the whole system, and the cheapest to close. `confirmedContribution
     * Count` on the contributor page is the one signal that speaks to usefulness rather than
     * volume, and it only means anything because the confirmations come from *other people*.
     * Without this check, a contributor writes a claim and confirms it in the next request, and
     * a number designed to say "others agreed" says "I agreed with myself".
     *
     * It also protects the reader-facing count: a field showing "confirmed by 3 people" must
     * not be counting its own author.
     *
     * Refused silently rather than thrown. A person who marks a step complete on a route they
     * contributed to has done nothing wrong, and `confirmStepFields` walks every field in the
     * step — some of which they may have written and some not. Throwing would abort the whole
     * confirmation over one field they happened to author. The other fields are still confirmed,
     * which is the honest outcome.
     */
    const current = await tx.field.findUnique({
      where: { id: input.fieldId },
      select: { currentRevision: { select: { authorId: true } } },
    })

    if (current?.currentRevision?.authorId === input.actor.id) {
      // Still touch the review date: the field *was* looked at by somebody who knows it.
      await tx.field.update({
        where: { id: input.fieldId },
        data: { reviewDueAt: input.reviewDueAt ?? null },
      })
      return
    }

    await tx.confirmation.upsert({
      where: { fieldId_authorId: { fieldId: input.fieldId, authorId: input.actor.id } },
      create: { fieldId: input.fieldId, authorId: input.actor.id },
      update: { createdAt: now },
    })
    await tx.field.update({
      where: { id: input.fieldId },
      data: { lastConfirmedAt: now, reviewDueAt: input.reviewDueAt ?? null },
    })
  })
}

/**
 * CONFIRM, for every live field in a step at once — FR-42, §16.5.
 *
 * The "Was this step still accurate?" prompt, which appears after a follower marks a step
 * complete because that is when their knowledge is freshest. Confirming a step is confirming
 * the claims inside it; there is no separate contribution type for this, and there must not
 * be — the prompt is a moment, not a new kind of action.
 *
 * Returns how many fields were confirmed, so the interface can say so plainly rather than
 * implying more happened than did.
 */
export async function confirmStepFields(
  input: Change & { stepId: string },
): Promise<{ confirmed: number }> {
  const fields = await prisma.field.findMany({
    where: { stepId: input.stepId, archivedAt: null },
    select: { id: true },
  })

  for (const field of fields) {
    await confirmField({ actor: input.actor, reason: input.reason, fieldId: field.id })
  }

  return { confirmed: fields.length }
}

/**
 * CHALLENGE — "this may be wrong" (FR-18, §16.4).
 *
 * Distinct from CONFIRM, from UPDATE, and from REPORT. A challenge carries a **reason**,
 * because §16.4 is explicit that it must not act as a generic dislike button — but the note
 * is optional, because FR-50 asks for minimal unnecessary form filling and a required essay
 * is how a concern goes unraised.
 *
 * It changes nothing about the field. The value stays, the source class stays, and the field
 * renders with an open challenge against it (FR-49, FR-70) until a revision answers it.
 * Nothing is hidden, nothing is queued for approval, and no moderator is involved.
 *
 * REPORT — "this may be dangerous" — is a different action with different consequences and
 * is deliberately not here. It is Phase 9 (CLAUDE.md §5).
 */
export async function challengeField(
  input: Change & { fieldId: string; reason: ChallengeReasonT; note?: string | null },
): Promise<{ challengeId: string }> {
  return write(input, async (tx) => {
    const challenge = await tx.challenge.create({
      data: {
        fieldId: input.fieldId,
        reason: input.reason,
        note: input.note ?? null,
        authorId: input.actor.id,
      },
    })
    return { challengeId: challenge.id }
  })
}

/**
 * Set or lift a field's quarantine — FR-36, §23.2. Phase 9.
 *
 * Lives here, with `confirmField` and `archiveField`, because `Field` is a revisioned model
 * and the Phase 3 boundary is absolute: only `src/server/revisions` writes those. Authorising
 * the action is `src/server/safety`'s job; performing it is this module's. The first draft put
 * both in the safety service and the architecture test caught it, which is the boundary
 * working rather than an inconvenience.
 *
 * **This creates no revision, and must not.** Quarantine is a safety state of the field, not a
 * change to what the field says — exactly like `lastConfirmedAt`. Writing a revision would put
 * a moderation action into the contribution history and misattribute it as an edit.
 *
 * **It deletes nothing.** The value, every revision and the whole history are untouched;
 * `src/server/routes/read.ts` simply stops returning the value while this is set. Lifting it
 * is `quarantinedAt: null` (FR-45, BR-15, invariants 1 and 4).
 */
export async function setFieldQuarantine(input: {
  fieldId: string
  quarantinedById: string | null
  note?: string | null
  quarantined: boolean
}): Promise<void> {
  await write({ actor: { id: input.quarantinedById } }, async (tx) => {
    await tx.field.update({
      where: { id: input.fieldId },
      data: input.quarantined
        ? {
            quarantinedAt: new Date(),
            quarantinedById: input.quarantinedById,
            quarantineNote: input.note ?? null,
          }
        : { quarantinedAt: null, quarantinedById: null, quarantineNote: null },
    })
  })
}

// ── Archival ─────────────────────────────────────────────────────────────────

/**
 * Archiving is the only removal available.
 *
 * The row stays, its revisions stay, and history queries still return it. It simply leaves
 * current views (FR-21, FR-45, BR-15, invariant 4). There is no delete counterpart to any
 * of these functions, and the runtime guard refuses `delete` on these models outright.
 */
export async function archiveField(
  input: Change & {
    fieldId: string
    /**
     * Committed with the archival — audit F11.
     *
     * A moderation outcome saying content was archived, written in the same transaction as
     * the archival itself. Recording the decision separately is how a report could end up
     * marked "content archived" beside a field that was still public.
     */
    alsoInTransaction?: WithinRevisionWrite
  },
): Promise<void> {
  await write(input, async (tx) => {
    await tx.field.update({ where: { id: input.fieldId }, data: { archivedAt: new Date() } })
    await input.alsoInTransaction?.(tx)
  })
}

export async function archiveStep(input: Change & { stepId: string }): Promise<void> {
  await write(input, async (tx) => {
    const routeId = await routeIdOfStep(tx, input.stepId)
    await tx.step.update({ where: { id: input.stepId }, data: { archivedAt: new Date() } })
    // Archiving a step drops the edges touching it out of the active graph too
    // (`activeGraph`), so this can only ever make the graph *less* connected — never
    // malformed. Validated anyway: the rule is that no structural write leaves corruption
    // behind, and an exception is how a rule stops being one.
    await assertGraphStillSound(tx, routeId)
  })
}

export async function archiveEdge(input: Change & { edgeId: string }): Promise<void> {
  await write(input, async (tx) => {
    const routeId = await routeIdOfEdge(tx, input.edgeId)
    await tx.stepEdge.update({ where: { id: input.edgeId }, data: { archivedAt: new Date() } })
    await assertGraphStillSound(tx, routeId)
  })
}

/**
 * Restore an archived step or connection — Phase 12E, FR-21, FR-45, BR-15, invariant 4.
 *
 * `restoreField` has existed since Phase 3 and these two had no counterpart, which made
 * archival reversible for a field and one-way for structure. That is the wrong asymmetry:
 * archiving a step is precisely the edit somebody makes by mistake — it takes a stage off the
 * road for every reader — and "archived is not deleted" is only meaningful if the content can
 * come back.
 *
 * Restoring is where the graph gate genuinely earns its place. Bringing back an archived edge
 * re-admits it to the active graph, and if the road was rewired in the meantime that edge can
 * close a cycle or duplicate a connection that now exists by another route. Neither is
 * detectable from the arguments; both are obvious from the resulting graph.
 */
export async function restoreStep(input: Change & { stepId: string }): Promise<void> {
  await write(input, async (tx) => {
    const routeId = await routeIdOfStep(tx, input.stepId)
    await tx.step.update({ where: { id: input.stepId }, data: { archivedAt: null } })
    await assertGraphStillSound(tx, routeId)
  })
}

export async function restoreEdge(input: Change & { edgeId: string }): Promise<void> {
  await write(input, async (tx) => {
    const routeId = await routeIdOfEdge(tx, input.edgeId)
    await tx.stepEdge.update({ where: { id: input.edgeId }, data: { archivedAt: null } })
    await assertGraphStillSound(tx, routeId)
  })
}

/** Restores archived content to current views. Archival is reversible; deletion would not be. */
export async function restoreField(input: Change & { fieldId: string }): Promise<void> {
  await write(input, async (tx) => {
    await tx.field.update({ where: { id: input.fieldId }, data: { archivedAt: null } })
  })
}

// ── Route operational state — Phase 11 ───────────────────────────────────────
//
// Lifecycle state and the merge pointer are properties of the `Route` *row*, not of its
// revisable content: `RouteRevision` holds the title and summary, and neither of these
// appears in it. They are nonetheless writes to a revisioned model, so they live here — the
// same boundary Phase 9's `setFieldQuarantine` had to respect, caught by the same
// architecture test.
//
// The split that keeps working: **deciding** whether a route may change standing belongs to
// `src/server/lifecycle`, which checks the administrator role and records the event;
// **performing** the write belongs here, because only this module may write a `Route`.

/**
 * Move a route's lifecycle state — FR-11, FR-38, FR-39, FR-46, §19.
 *
 * **Creates no revision, and must not.** A route going quiet is not somebody editing what the
 * route says; putting it in the contribution history would misattribute a system observation
 * as an edit, exactly as it would for quarantine. The audit trail for these lives in
 * `RouteLifecycleEvent` instead, which is where a reason and an actor can be recorded
 * honestly — including the honest absence of an actor when nothing but the clock decided.
 *
 * **Deletes nothing.** Every state here is a change of prominence, never of content: the
 * steps, fields, revisions and followers of a dormant or archived route are untouched, and
 * the route stays readable at its own address (FR-45, BR-15, invariants 1 and 4).
 */
export async function setRouteLifecycleState(input: {
  routeId: string
  state: RouteLifecycleStateT
  /** Null for an automatic transition — the absence of a person, not an anonymous one. */
  actorId: string | null
  /**
   * The audit event, written in this same transaction — audit F4.
   *
   * The state and the record of why it moved commit together or not at all. They used to be
   * two transactions, which meant a route could end up quietly reclassified with nothing
   * saying who did it or on what evidence — and `RouteLifecycleEvent` exists precisely so
   * that question has an answer.
   */
  alsoInTransaction?: WithinRevisionWrite
}): Promise<void> {
  await write({ actor: { id: input.actorId, system: input.actorId === null } }, async (tx) => {
    await tx.route.update({
      where: { id: input.routeId },
      data: { lifecycleState: input.state },
    })
    await input.alsoInTransaction?.(tx)
  })
}

/**
 * Point a duplicate route at the route that supersedes it, or clear that pointer —
 * FR-40, FR-58, BR-25, D-38, §40.4, invariant 20.
 *
 * **This is the entire physical effect of a merge.** No step, field, revision, contributor
 * attribution or journey is touched by it, which is why both routes keep their whole history
 * and both follower sets survive: nothing was moved, so nothing could be lost. The duplicate
 * simply leaves search and gains a signpost.
 *
 * Reversible by passing `mergedIntoId: null`. A merge is a judgement about whether two
 * journeys are the same, §40.1 exists to protect the routes where the answer is no, and a
 * judgement that cannot be withdrawn is one nobody should make.
 */
export async function setRouteMergePointer(input: {
  routeId: string
  mergedIntoId: string | null
  actorId: string
  note?: string | null
  /** The merge or unmerge record, committed with the pointer it describes — audit F4. */
  alsoInTransaction?: WithinRevisionWrite
}): Promise<void> {
  await write({ actor: { id: input.actorId } }, async (tx) => {
    await tx.route.update({
      where: { id: input.routeId },
      data:
        input.mergedIntoId === null
          ? { mergedIntoId: null, mergedAt: null, mergedById: null, mergeNote: null }
          : {
              mergedIntoId: input.mergedIntoId,
              mergedAt: new Date(),
              mergedById: input.actorId,
              mergeNote: input.note ?? null,
            },
    })
    await input.alsoInTransaction?.(tx)
  })
}
