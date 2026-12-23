import Link from 'next/link'
import type { ReactNode } from 'react'

import {
  deleteJourneyAction,
  setCompletionAction,
  unfollowRouteAction,
} from '@/app/[locale]/routes/[slug]/journey/actions'
import { Disclosure, LinkButton, buttonClass } from '@/components/ui'
import { PanelHead } from '@/components/workspace'
import { JourneyStepStatus } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { shadowSince } from '@/server/changes/read'
import { followerChangeReport } from '@/server/journeys/changes'
import type { JourneyView } from '@/server/journeys/read'

import { day, nextStage, stagesDone, type JourneyStage } from './stages'
import { Check, Tasks } from './tasks'

/**
 * The journey with no stage open: what comes next, every stage, and what changed on the way.
 * Everything here is private, so the caller must have read the journey with the viewer's id.
 */
export function JourneyPanel({
  journey,
  stages,
  band,
  userId,
  locale,
  slug,
  dictionary: t,
}: {
  journey: JourneyView
  stages: readonly JourneyStage[]
  /** The route as one thin band, with this person's progress on it. */
  band: ReactNode
  userId: string
  locale: string
  slug: string
  dictionary: Dictionary
}) {
  const base = `/${locale}/routes/${slug}/journey`
  const next = nextStage(stages)
  const completed = journey.selfReportedCompletedAt !== null
  const live = new Set(stages.map((stage) => stage.id))
  // A task tied to a stage is listed on that stage. If the stage has gone, it is listed here.
  const loose = journey.tasks.filter((task) => task.stepId === null || !live.has(task.stepId))

  return (
    <>
      <PanelHead
        title={t.journey.title}
        meta={`${t.journey.overall(stagesDone(stages), stages.length)} · ${t.journey.privateBadge}`}
      />
      <div className="grid gap-x-10 gap-y-6 px-5 py-5 @2xl:grid-cols-2 @2xl:items-start">
        <div className="grid gap-5">
          {/* A phone has no room for the road beside this, so the band stands in for it. */}
          <div className="md:hidden">{band}</div>
          {completed ? (
            <p className="text-body text-ink-900">{t.journey.completedNote}</p>
          ) : next === null ? (
            <section>
              <p className="mb-4 text-panel font-semibold text-ink-900">{t.journey.nothingLeft}</p>
              <CompletionForm journey={journey} slug={slug} dictionary={t} tone="primary" />
            </section>
          ) : (
            <section aria-labelledby="journey-next">
              <h3 id="journey-next" className="text-meta text-ink-500">
                {t.journey.next}
              </h3>
              <p className="mt-1 text-panel font-semibold text-balance text-ink-900">
                {next.label}
              </p>
              {next.progress?.targetDate ? (
                <p className="mt-1 text-meta text-ink-700">
                  {t.journey.targetOn(day(next.progress.targetDate))}
                </p>
              ) : null}
              <div className="mt-4">
                <LinkButton href={`${base}?step=${encodeURIComponent(next.id)}`}>
                  {t.journey.openStage}
                </LinkButton>
              </div>
            </section>
          )}

          <ChangesForYou
            userId={userId}
            routeId={journey.routeId}
            locale={locale}
            slug={slug}
            dictionary={t}
          />
        </div>

        <section className="@2xl:col-start-2 @2xl:row-span-3 @2xl:row-start-1">
          <h3 className="text-body font-semibold text-ink-900">{t.journey.stagesTitle}</h3>
          <ol className="mt-1 divide-y divide-hairline">
            {stages.map((stage) => (
              <li key={stage.id}>
                <StageRow stage={stage} base={base} dictionary={t} />
              </li>
            ))}
          </ol>
        </section>

        <Tasks tasks={loose} journeyId={journey.id} slug={slug} dictionary={t} />

        <Disclosure
          summary={t.journey.manage}
          className="border-t border-hairline pt-2 [&>summary]:min-h-11"
        >
          <div className="grid justify-items-start gap-5 pt-2 pb-4">
            {next === null && !completed ? null : (
              <CompletionForm journey={journey} slug={slug} dictionary={t} tone="secondary" />
            )}
            <form action={unfollowRouteAction}>
              <input type="hidden" name="journeyId" value={journey.id} />
              <input type="hidden" name="slug" value={slug} />
              <button type="submit" className={buttonClass('secondary', { className: 'vx-press' })}>
                {t.journey.unfollow}
              </button>
              <p className="mt-1.5 text-meta text-ink-500">{t.journey.unfollowNote}</p>
            </form>
            <Disclosure
              summary={t.journey.deleteSummary}
              tone="caution"
              className="w-full [&>summary]:min-h-11"
            >
              <form action={deleteJourneyAction} className="pt-1">
                <input type="hidden" name="journeyId" value={journey.id} />
                <input type="hidden" name="slug" value={slug} />
                <p className="text-meta text-ink-900">{t.journey.deleteExplainer}</p>
                <button
                  type="submit"
                  className={buttonClass('caution', {
                    className: 'vx-press mt-3',
                  })}
                >
                  {t.journey.deletePermanently}
                </button>
              </form>
            </Disclosure>
          </div>
        </Disclosure>
      </div>
    </>
  )
}

/** One stage: its number, its name, and a second line only when there is something to say. */
function StageRow({
  stage,
  base,
  dictionary: t,
}: {
  stage: JourneyStage
  base: string
  dictionary: Dictionary
}) {
  const completed = stage.status === JourneyStepStatus.completed
  const untouched = stage.status === JourneyStepStatus.not_started
  // Both have a sign of their own: a tick, and nothing at all.
  const quiet = completed || untouched
  const date = completed
    ? stage.progress?.actualDate
      ? day(stage.progress.actualDate)
      : null
    : stage.progress?.targetDate
      ? t.journey.targetOn(day(stage.progress.targetDate))
      : null

  return (
    <Link
      href={`${base}?step=${encodeURIComponent(stage.id)}`}
      className="relative -mx-3 flex min-h-11 items-start gap-3 rounded-control px-3 py-2.5 transition-colors hover:bg-surface-muted active:bg-surface-muted"
    >
      <span className="w-6 shrink-0 text-right text-body text-ink-500 tabular-nums">
        {stage.ordinal}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-body ${completed ? 'text-ink-700' : 'text-ink-900'}`}>
          {stage.label}
        </span>
        {quiet ? <span className="sr-only">{t.journeyStepStatus[stage.status]}</span> : null}
        {quiet && date === null ? null : (
          <span className="flex flex-wrap gap-x-2 text-meta text-ink-500">
            {quiet ? null : (
              <span className="font-medium text-brand-700">
                {t.journeyStepStatus[stage.status]}
              </span>
            )}
            {date === null ? null : <span>{date}</span>}
          </span>
        )}
      </span>
      {completed ? (
        <span className="mt-1.5 shrink-0 text-brand-700">
          <Check />
        </span>
      ) : null}
    </Link>
  )
}

/** Completion is the reader's own statement, never a claim this platform checks (FR-41). */
function CompletionForm({
  journey,
  slug,
  tone,
  dictionary: t,
}: {
  journey: JourneyView
  slug: string
  tone: 'primary' | 'secondary'
  dictionary: Dictionary
}) {
  const completed = journey.selfReportedCompletedAt !== null
  return (
    <form action={setCompletionAction}>
      <input type="hidden" name="journeyId" value={journey.id} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="markCompleted" value={completed ? 'no' : 'yes'} />
      <button type="submit" className={buttonClass(tone, { className: 'vx-press' })}>
        {completed ? t.journey.unmarkCompleted : t.journey.markCompleted}
      </button>
    </form>
  )
}

/**
 * Changes and disruptions that touch a stage this person has not finished, one line each
 * (FR-29). The rest are on the Changes tab. It only reads: nothing here can alter progress.
 */
async function ChangesForYou({
  userId,
  routeId,
  locale,
  slug,
  dictionary: t,
}: {
  userId: string
  routeId: string
  locale: string
  slug: string
  dictionary: Dictionary
}) {
  const report = await followerChangeReport(userId, routeId, {
    now: new Date(),
  })
  if (report === null) return null
  const shadow = await shadowSince(routeId, report.startedAt)

  const lines = [
    ...report.disruptions
      .filter((entry) => entry.relevance.weight === 'caution')
      .map(({ disruption, relevance }) => ({
        id: disruption.id,
        title: disruption.title,
        bearing: t.changes.disruptionBearing[relevance.bearing],
      })),
    ...report.changes
      .filter((entry) => entry.relevance.weight === 'caution')
      .map(({ change, relevance }) => ({
        id: change.id,
        title: change.title,
        bearing: change.stepLabel ?? t.changes.bearing[relevance.bearing],
      })),
  ]
  const reshaped = shadow.comparison.structureChanged
  if (lines.length === 0 && !reshaped) return null

  return (
    <section>
      {lines.length === 0 ? null : (
        <>
          <h3 className="text-body font-semibold text-caution-900">
            {t.changes.needsAttention(report.needsAttention)}
          </h3>
          <ul className="mt-1 divide-y divide-hairline">
            {lines.map((line) => (
              <li key={line.id} className="py-2">
                <p className="text-body text-ink-900">{line.title}</p>
                <p className="text-meta text-ink-500">{line.bearing}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {reshaped ? <p className="mt-1 text-meta text-ink-700">{t.journey.routeChanged}</p> : null}
      <Link
        href={`/${locale}/routes/${slug}/changes`}
        className="inline-flex min-h-11 items-center text-meta font-medium text-brand-700 underline decoration-hairline underline-offset-2 hover:decoration-current"
      >
        {t.journey.seeChanges}
      </Link>
    </section>
  )
}
