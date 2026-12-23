import Link from 'next/link'

import { buttonClass, LinkButton } from '@/components/ui'
import { FIRST_FACTS, type FirstFact } from '@/domain/starter-stages'
import type { Dictionary } from '@/i18n/dictionaries/en'

/** What adding a route takes, before somebody signs in to do it. */
export function BuildOutline({ steps }: { steps: readonly string[] }) {
  return (
    <ol className="mt-5 space-y-2 text-body text-ink-900">
      {steps.map((step, index) => (
        <li key={step} className="flex gap-3">
          <span aria-hidden="true" className="font-semibold text-brand-700 tabular-nums">
            {index + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
  )
}

const GUIDE_CARD = 'rounded-panel border border-hairline bg-surface p-4 shadow-panel'

const GUIDE_LINK =
  'inline-flex min-h-11 items-center text-meta font-medium text-brand-700 underline decoration-hairline underline-offset-2 lg:min-h-9'

/** Each points at the form of the same name in "Improve this route". */
const CHANGES = ['add', 'stages', 'connect', 'name'] as const

export interface GuideStage {
  readonly id: string
  readonly label: string
  readonly ordinal: number
  readonly facts: number
  readonly timed: boolean
  readonly href: string
}

const nextEmpty = (stages: readonly GuideStage[], after = 0) =>
  stages.find((stage) => stage.facts === 0 && stage.ordinal > after) ??
  stages.find((stage) => stage.facts === 0)

/**
 * The last part of adding a route: which stages still need a fact, and a way to the next one.
 * Only `?build=1` shows it, so a reader never meets it. It counts, and never blocks.
 */
export function BuildGuide({
  stages,
  closeHref,
  dictionary: t,
}: {
  stages: readonly GuideStage[]
  closeHref: string
  dictionary: Dictionary
}) {
  const next = nextEmpty(stages)
  const done = stages.filter((stage) => stage.facts > 0).length
  return (
    <section
      id="build-guide"
      aria-labelledby="build-guide-title"
      data-build-guide
      className={`scroll-mt-32 ${GUIDE_CARD}`}
    >
      <h3 id="build-guide-title" className="text-body font-semibold text-ink-900">
        {stages.length === 0 ? t.build.guideEmpty : t.build.guideTitle}
      </h3>
      {stages.length === 0 ? null : (
        <>
          <p className="mt-1 text-meta text-ink-700">
            {next === undefined ? t.build.guideDone : t.build.guideNote}
          </p>
          {next === undefined ? null : (
            <LinkButton href={next.href} className="mt-3 max-sm:w-full">
              {t.build.guideNext(next.label)}
            </LinkButton>
          )}
          <p className="mt-4 text-meta font-medium text-ink-900">
            {t.build.guideProgress(done, stages.length)}
          </p>
          <ol className="mt-1 divide-y divide-hairline">
            {stages.map((stage) => (
              <li key={stage.id}>
                <Link
                  href={stage.href}
                  className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-control px-2 py-2 text-meta transition-colors hover:bg-surface-muted lg:min-h-9"
                >
                  <span className="min-w-0 text-ink-900">
                    {stage.ordinal}. {stage.label}
                  </span>
                  <span className="shrink-0 text-ink-700">
                    {t.build.guideStage(stage.facts, stage.timed)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
      <div className="mt-4 border-t border-hairline pt-3">
        <h4 className="text-meta font-semibold text-ink-900">{t.build.changeTitle}</h4>
        <ul className="mt-1">
          {CHANGES.map((change) =>
            stages.length === 0 && change !== 'add' && change !== 'name' ? null : (
              <li key={change}>
                {/* A plain anchor, because the browser then opens the folded form it points into. */}
                <a href={`#edit-${change}`} className={GUIDE_LINK}>
                  {t.build.change[change]}
                </a>
              </li>
            ),
          )}
        </ul>
        <p className="mt-1 text-meta text-ink-700">{t.build.changeNote}</p>
      </div>
      <CloseGuide href={closeHref} dictionary={t} />
    </section>
  )
}

/** The same guide inside one stage: what to add here, then where to go. */
export function BuildStageGuide({
  stage,
  stages,
  adding,
  addHref,
  overviewHref,
  dictionary: t,
}: {
  stage: GuideStage
  stages: readonly GuideStage[]
  /** The kind of fact they picked, if they have. */
  adding: FirstFact | null
  addHref: (kind: FirstFact) => string
  overviewHref: string
  dictionary: Dictionary
}) {
  const next = nextEmpty(stages, stage.ordinal)
  const done = stages.filter((each) => each.facts > 0).length
  return (
    <section aria-label={t.build.guideOpen} data-build-guide className={`text-meta text-ink-900 ${GUIDE_CARD}`}>
      <p className="font-medium">{t.build.guideProgress(done, stages.length)}</p>
      <h3 className="mt-3 font-semibold">{t.build.addWhat}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {FIRST_FACTS.map((kind) => (
          <li key={kind}>
            <Link
              href={addHref(kind)}
              aria-current={kind === adding ? 'true' : undefined}
              className={buttonClass(kind === adding ? 'primary' : 'secondary', {
                size: 'compact',
                className: 'max-lg:min-h-11',
              })}
            >
              {t.build.kinds[kind]}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-ink-700">{t.build.addMore}</p>
      {stage.timed ? null : <p className="mt-1 text-ink-700">{t.build.stageLength}</p>}
      {stage.facts === 0 ? null : (
        <LinkButton href={next?.href ?? overviewHref} className="mt-3">
          {next === undefined ? t.build.guideClose : t.build.guideNext(next.label)}
        </LinkButton>
      )}
    </section>
  )
}

function CloseGuide({ href, dictionary: t }: { href: string; dictionary: Dictionary }) {
  return (
    <Link
      href={href}
      className={GUIDE_LINK}
    >
      {t.build.guideClose}
    </Link>
  )
}
