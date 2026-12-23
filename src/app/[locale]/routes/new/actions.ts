'use server'

import { redirect } from 'next/navigation'

import type { SimilarRoute } from '@/components/form-steps'
import { ROUTE_MECHANISMS, STEP_CATEGORIES, STUDY_LEVELS } from '@/domain/enums'
import { STAGE_FITS } from '@/domain/graph/compose'
import { MAX_STARTER_STAGES } from '@/domain/starter-stages'
import {
  boundedOptionalText,
  ContributionInputError,
  countryCode,
  LIMITS,
  optionalEnum,
  optionalWholeNumber,
  requiredEnum,
  requiredText,
} from '@/lib/contribution-input'
import { text } from '@/lib/form-fields'
import { currentViewer } from '@/server/auth'
import { createRoute, type NewStage } from '@/server/revisions/service'
import { searchRoutes } from '@/server/routes/read'

/**
 * Create a route — Phase 8, FR-13, VR-09.
 *
 * **The route is published the moment it is created, as `experimental`.** There is no draft
 * state, no submission for review and no publish button: a new route is real, visible and
 * honestly labelled as immature (FR-74, §18.1). The lifecycle default lives in the schema, so
 * this action cannot accidentally create anything more established than that.
 *
 * **Creating a route confers no ownership** (FR-44, BR-01, D-18). `createdById` is attribution
 * and nothing else — there is no owner column, and the very next signed-in visitor can revise
 * every field in it.
 *
 * The form guides a newcomer through the journey, its stages and a name (VR-09). There is still
 * one submission: the route and its stages are created together, so a road is never published
 * half-made because somebody left between two forms. Facts are added on the route, one stage at
 * a time, and `?build=1` keeps the guide beside the person who came from here.
 */

function slugFrom(title: string, origin: string, destination: string): string {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .filter(Boolean)
    .slice(0, 6)
    .join('-')

  // A short random suffix rather than a collision retry loop: slugs are addresses, not names,
  // and two people creating "germany-masters" on the same day is ordinary rather than an error.
  const suffix = Math.random().toString(36).slice(2, 7)
  return `${origin.toLowerCase()}-${destination.toLowerCase()}-${words || 'route'}-${suffix}`
}

const MAX_STAGE_DAYS = 3650

/** The ticked stages, in the order the form lists them. */
function chosenStages(formData: FormData): NewStage[] {
  const ids = formData.getAll('stage').filter((id): id is string => typeof id === 'string')
  const chosen = ids.filter((id) => text(formData, `use-${id}`) !== '')
  if (chosen.length > MAX_STARTER_STAGES) {
    throw new ContributionInputError('stage', `Add at most ${MAX_STARTER_STAGES} stages at once.`)
  }
  return chosen.map((id) => ({
    label: requiredText(formData, `label-${id}`, { max: LIMITS.stepLabel, label: 'A stage name' }),
    category: requiredEnum(formData, `category-${id}`, STEP_CATEGORIES, 'The kind of stage'),
    fit: optionalEnum(formData, `fit-${id}`, STAGE_FITS, 'How a stage fits') ?? 'everyone',
    typicalDurationDays: optionalWholeNumber(formData, `days-${id}`, {
      max: MAX_STAGE_DAYS,
      label: 'The usual length',
    }),
  }))
}

/** Routes that already cover the same journey, so a newcomer can improve one instead. */
export async function similarRoutes(
  locale: string,
  from: string,
  to: string,
  level: string,
): Promise<readonly SimilarRoute[]> {
  const studyLevel = STUDY_LEVELS.find((known) => known === level)
  if (studyLevel === undefined || !/^[A-Z]{2}$/.test(from) || !/^[A-Z]{2}$/.test(to)) return []
  const { routes } = await searchRoutes({
    originCountry: from,
    destinationCountry: to,
    studyLevel,
  })
  return routes
    .slice(0, 5)
    .map((route) => ({ title: route.title, href: `/${locale}/routes/${route.slug}` }))
}

/**
 * Everything below is validated here rather than by the form — audit F9.
 *
 * This action is a POST endpoint reachable without the page ever rendering, so `required`,
 * `maxlength` and a `<select>` of valid options are advisory. What is published is decided
 * here, and a route is public knowledge somebody else will rely on (FR-13, FR-75).
 *
 * Three specific failures this closes, all of which produced a *published* route:
 *
 *   * `.slice(0, 2)` on the country turned "Bangladesh" into "BA" — Bosnia and Herzegovina —
 *     and `Char(2)` accepted it.
 *   * An unrecognised study level became `masters`, so a PhD route published as a Master's.
 *   * A whitespace-only title became an empty one, giving a route no name at all — and the
 *     slug is derived from the title, so it became `bd-de-route-<random>`.
 *
 * Refusal rather than substitution, throughout: publishing something under a contributor's
 * name that they did not choose is not the safe side of a guess.
 */
export async function createRouteAction(formData: FormData): Promise<void> {
  const locale = text(formData, 'locale')
  const viewer = await currentViewer()
  if (!viewer) redirect(`/${locale}/signin?next=${encodeURIComponent(`/${locale}/routes/new`)}`)

  const title = requiredText(formData, 'title', { max: LIMITS.title, label: 'A route title' })
  const origin = countryCode(formData, 'originCountry', 'The origin country')
  const destination = countryCode(formData, 'destinationCountry', 'The destination country')

  // A route from a country to itself is not a route to study abroad, and the whole search
  // model is origin → destination (FR-01, §9).
  if (origin === destination) {
    throw new ContributionInputError(
      'destinationCountry',
      'A route needs a different origin and destination. This one has the same country for both.',
    )
  }

  const slug = slugFrom(title, origin, destination)

  await createRoute({
    actor: { id: viewer.id },
    slug,
    originCountry: origin,
    destinationCountry: destination,
    studyLevel: requiredEnum(formData, 'studyLevel', STUDY_LEVELS, 'Study level'),
    intake: boundedOptionalText(formData, 'routeIntake', {
      max: LIMITS.intake,
      label: 'The intake',
    }),
    mechanism: optionalEnum(formData, 'mechanism', ROUTE_MECHANISMS, 'Route type'),
    title,
    summary: boundedOptionalText(formData, 'summary', {
      max: LIMITS.summary,
      label: 'The summary',
    }),
    reason: boundedOptionalText(formData, 'reason', { max: LIMITS.note, label: 'The reason' }),
    stages: chosenStages(formData),
  })

  // Straight to the route, with the guide open. Nothing is waiting for approval.
  redirect(`/${locale}/routes/${slug}?build=1#build-guide`)
}
