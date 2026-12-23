import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageCanvas } from '@/components/layout'
import { buttonClass, FormField, inputClass, LinkButton } from '@/components/ui'
import { ROUTE_MECHANISMS, STUDY_LEVELS } from '@/domain/enums'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { countryName } from '@/lib/country-name'
import { currentViewer } from '@/server/auth'

import { createRouteAction } from './actions'

/**
 * Add a route. Only the basics are asked here: the route is published at once as experimental,
 * and its stages are added on the route itself.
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

  return (
    <PageCanvas sheet="narrow" className="py-10">
      <div className="max-w-160">
        <h1 className="text-title font-semibold text-ink-900">{t.contribute.createRoute}</h1>
        <p className="mt-3 text-body text-ink-700">{t.contribute.createRouteLede}</p>

        <form action={createRouteAction} className="mt-8 grid gap-6 sm:grid-cols-2">
          <input type="hidden" name="locale" value={locale} />

          <FormField label={t.contribute.from}>
            <select name="originCountry" required defaultValue="BD" className={INPUT}>
              {countries}
            </select>
          </FormField>
          <FormField label={t.contribute.to}>
            <select name="destinationCountry" required defaultValue="" className={INPUT}>
              <option value="" disabled>
                {t.contribute.chooseCountry}
              </option>
              {countries}
            </select>
          </FormField>

          <FormField label={t.search.studyLevel}>
            <select name="studyLevel" className={INPUT}>
              {STUDY_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {t.studyLevel[level]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t.search.mechanism}>
            <select name="mechanism" className={INPUT} defaultValue="">
              <option value="">{t.search.any}</option>
              {ROUTE_MECHANISMS.map((mechanism) => (
                <option key={mechanism} value={mechanism}>
                  {t.routeMechanism[mechanism]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label={t.contribute.routeTitle} className="sm:col-span-2">
            <input type="text" name="title" required maxLength={120} className={INPUT} />
          </FormField>
          <FormField label={optional(t.search.intake)} className="sm:col-span-2">
            <input type="text" name="routeIntake" className={INPUT} placeholder={t.contribute.intakeExample} />
          </FormField>
          <FormField label={optional(t.contribute.routeSummary)} className="sm:col-span-2">
            <textarea name="summary" rows={3} className={INPUT} />
          </FormField>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:col-span-2">
            <button type="submit" className={`vx-press ${buttonClass('primary')}`}>
              {t.contribute.publish}
            </button>
            <p className="text-meta text-ink-500">{t.contribute.createRouteNext}</p>
          </div>
        </form>
      </div>
    </PageCanvas>
  )
}
