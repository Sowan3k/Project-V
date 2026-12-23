import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BuildOutline } from '@/components/build-guide'
import { FormSteps } from '@/components/form-steps'
import { PageCanvas } from '@/components/layout'
import { OwnChoice } from '@/components/own-choice'
import { StagePicker } from '@/components/stage-picker'
import { buttonClass, FormField, inputClass, LinkButton } from '@/components/ui'
import { ROUTE_MECHANISMS, RouteMechanism, STUDY_LEVELS, StudyLevel } from '@/domain/enums'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { LIMITS } from '@/lib/contribution-input'
import { countryName } from '@/lib/country-name'
import { currentViewer } from '@/server/auth'

import { createRouteAction, similarRoutes } from './actions'

/**
 * Add a route: the journey, its stages, then a name. The guide begins here and nowhere else.
 * With a script the form shows one part at a time; without one it is a single page.
 */
export const dynamic = 'force-dynamic'

const INPUT = inputClass()

/** Every assigned ISO 3166 code, and Kosovo. The page shows names and submits codes. */
const COUNTRY_CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'
const COUNTRIES = COUNTRY_CODES.split(' ')
  .map((code) => ({ code, name: countryName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name))

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  return { title: t.meta.newRouteTitle }
}

export default async function NewRoutePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)
  const viewer = await currentViewer()

  if (!viewer) {
    return (
      <PageCanvas sheet="narrow" className="py-12">
        <h1 className="text-title font-semibold text-ink-900">{t.contribute.createRoute}</h1>
        <p className="mt-3 text-body text-ink-700">{t.contribute.createRouteSignIn}</p>
        <BuildOutline steps={t.build.outline} />
        <div className="mt-6">
          <LinkButton href={`/${locale}/signin?next=${encodeURIComponent(`/${locale}/routes/new`)}`}>
            {t.auth.signIn}
          </LinkButton>
        </div>
      </PageCanvas>
    )
  }

  const countries = COUNTRIES.map(({ code, name }) => (
    <option key={code} value={code}>
      {name}
    </option>
  ))
  const optional = (label: string) => (
    <>
      {label} <span className="font-normal text-ink-500">{t.contribute.optional}</span>
    </>
  )

  const nav = (part: 'first' | 'middle') => (
    <div className="vx-script vx-form-actions mt-6">
      <button type="button" data-next className={`vx-press ${buttonClass('primary')}`}>
        {t.build.next}
      </button>
      {part === 'first' ? null : <BackButton label={t.build.back} />}
    </div>
  )

  return (
    <PageCanvas sheet="narrow" className="pt-10 pb-6">
      <div className="max-w-160">
        <h1 className="text-title font-semibold text-ink-900">{t.contribute.createRoute}</h1>

        <FormSteps similar={similarRoutes.bind(null, locale)}>
          <ol aria-label={t.build.progress} className="vx-build-marks mt-5 flex gap-2 text-meta">
            {t.build.parts.map((part, index) => (
              <li
                key={part.mark}
                data-mark
                aria-current={index === 0 ? 'step' : undefined}
                className="flex-1 border-t-4 border-hairline pt-2 text-ink-500"
              >
                <span className="tabular-nums">{index + 1}.</span> {part.mark}
              </li>
            ))}
          </ol>

          <form action={createRouteAction} className="mt-8 space-y-12">
            <input type="hidden" name="locale" value={locale} />

            <section data-part>
              <PartHead {...t.build.parts[0]} />
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <FormField label={t.contribute.from}>
                  <select name="originCountry" required defaultValue="BD" className={INPUT}>
                    {countries}
                  </select>
                </FormField>
                <FormField label={t.contribute.to}>
                  <select
                    name="destinationCountry"
                    required
                    defaultValue=""
                    data-same={t.build.sameCountry}
                    className={INPUT}
                  >
                    <option value="" disabled>
                      {t.contribute.chooseCountry}
                    </option>
                    {countries}
                  </select>
                </FormField>
                {/* Each keeps its own column, so the words for "other" open under their list. */}
                <div className="grid content-start gap-6">
                  <OwnChoice
                    name="studyLevel"
                    label={t.search.studyLevel}
                    choices={STUDY_LEVELS.map((value) => ({ value, label: t.studyLevel[value] }))}
                    defaultValue={STUDY_LEVELS[0]}
                    own={{
                      value: StudyLevel.other,
                      name: 'studyLevelName',
                      label: t.own.level,
                      hint: t.own.levelHint,
                    }}
                    className={INPUT}
                  />
                </div>
                <div className="grid content-start gap-6">
                  <OwnChoice
                    name="mechanism"
                    label={t.search.mechanism}
                    choices={ROUTE_MECHANISMS.map((value) => ({ value, label: t.routeMechanism[value] }))}
                    empty={{ label: t.search.any, allowed: true }}
                    own={{
                      value: RouteMechanism.other_mechanism,
                      name: 'mechanismName',
                      label: t.own.mechanism,
                      hint: t.own.mechanismHint,
                    }}
                    className={INPUT}
                  />
                </div>
              </div>
              <div
                data-similar
                hidden
                tabIndex={-1}
                role="status"
                className="mt-6 rounded-panel border border-hairline bg-surface p-4 text-body shadow-raised text-ink-900 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:font-medium [&_a]:text-brand-700 [&_a]:underline"
              >
                <p className="font-semibold">{t.build.similarTitle}</p>
                <p className="mt-1 text-ink-700">{t.build.similarNote}</p>
                <ul className="mt-1" />
              </div>
              {nav('first')}
            </section>

            <section data-part data-off="">
              <PartHead {...t.build.parts[1]} />
              <StagePicker dictionary={t} />
              {nav('middle')}
            </section>

            <section data-part data-off="">
              <PartHead {...t.build.parts[2]} />
              <div className="mt-6 grid gap-6">
                <FormField label={t.contribute.routeTitle}>
                  <input
                    type="text"
                    name="title"
                    required
                    maxLength={120}
                    data-pattern={t.build.titlePattern}
                    className={INPUT}
                  />
                </FormField>
                <FormField label={optional(t.search.intake)}>
                  <input
                    type="text"
                    name="routeIntake"
                    maxLength={LIMITS.intake}
                    className={INPUT}
                    placeholder={t.contribute.intakeExample}
                  />
                </FormField>
                <FormField label={optional(t.contribute.routeSummary)}>
                  <textarea name="summary" rows={3} maxLength={LIMITS.summary} className={INPUT} />
                </FormField>
              </div>
              <div className="vx-script mt-6 text-body text-ink-700">
                <h3 className="font-semibold text-ink-900">{t.build.reviewTitle}</h3>
                <ol data-review className="mt-1 list-decimal space-y-1 pl-6" />
                <p data-review-none>{t.build.reviewNone}</p>
              </div>
              <p className="mt-6 text-meta text-ink-500">{t.contribute.createRouteLede}</p>
              <div className="vx-form-actions mt-4">
                <button type="submit" className={`vx-press ${buttonClass('primary')}`}>
                  {t.contribute.publish}
                </button>
                <BackButton label={t.build.back} />
              </div>
            </section>
          </form>
        </FormSteps>
      </div>
    </PageCanvas>
  )
}

function PartHead({ title, note }: { title: string; note: string }) {
  return (
    <>
      <h2 data-part-title tabIndex={-1} className="text-section font-semibold text-ink-900 outline-none">
        {title}
      </h2>
      <p className="mt-1 max-w-prose text-body text-ink-700">{note}</p>
    </>
  )
}

function BackButton({ label }: { label: string }) {
  return (
    <button type="button" data-back className={`vx-script ${buttonClass('secondary')}`}>
      {label}
    </button>
  )
}
