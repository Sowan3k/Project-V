import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Moment, momentText, QueueHead, WorkCell, WorkRow, WorkTable } from '@/components/admin/work-table'
import { PageCanvas } from '@/components/layout'
import { buttonClass, Disclosure, FormField, inputClass } from '@/components/ui'
import { RECORDABLE_REPORT_OUTCOMES } from '@/domain/enums'
import { isLocale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { informationName } from '@/i18n/own-names'
import { getDictionary } from '@/i18n/get-dictionary'
import { countryName } from '@/lib/country-name'
import { currentViewer } from '@/server/auth'
import {
  fieldsWithOpenReports,
  NotAnAdministratorError,
  type ReportedField,
} from '@/server/safety/service'

import { handleReportAction, quarantineFieldAction, releaseFieldAction } from '../actions'

/**
 * Never indexed. The page answers 404 to anyone but an administrator; this only stops an
 * indexed address from advertising that it exists.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const INPUT = inputClass('compact', 'text-ellipsis max-lg:min-h-11')

/**
 * The administrator's queue (FR-36, FR-71, §23.2, §23.3).
 *
 * It shows what was reported and why, and recommends nothing: no severity, no score, no
 * suggested action. It says how many people reported a value and never names them. The role is
 * checked in the service, and everyone else gets a plain not-found.
 */
export default async function AdminReportsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const viewer = await currentViewer()
  if (!viewer) notFound()

  let queue
  try {
    queue = await fieldsWithOpenReports(viewer.id)
  } catch (error) {
    // A non-administrator gets a 404, not a 403. There is no reason to tell somebody that a
    // moderation queue exists and they are not allowed into it.
    if (error instanceof NotAnAdministratorError) notFound()
    throw error
  }

  return (
    <PageCanvas className="py-8">
      <QueueHead current="reports" locale={locale} dictionary={t} />

      {queue.length === 0 ? (
        <p className="mt-6 text-body text-ink-900">
          {t.admin.empty} <span className="text-ink-500">{t.admin.emptyNote}</span>
        </p>
      ) : (
        <WorkTable
          label={t.admin.title}
          columns={[
            { label: t.admin.content },
            { label: t.admin.reports },
            { label: t.admin.decision },
          ]}
        >
          {queue.map((item) => (
            <ReportedRow key={item.fieldId} item={item} locale={locale} dictionary={t} />
          ))}
        </WorkTable>
      )}
    </PageCanvas>
  )
}

function ReportedRow({
  item,
  locale,
  dictionary: t,
}: {
  item: ReportedField
  locale: string
  dictionary: Dictionary
}) {
  return (
    <WorkRow>
      <WorkCell>
        <Link
          href={`/${locale}/routes/${item.routeSlug}?step=${encodeURIComponent(item.stepId)}#field-${item.fieldId}`}
          className="font-medium text-brand-700 underline decoration-hairline underline-offset-2 hover:decoration-current"
        >
          {t.route.betweenCountries(countryName(item.originCountry), countryName(item.destinationCountry))}
          {item.stepLabel === '' ? '' : `: ${item.stepLabel}`}
        </Link>
        <p className="mt-0.5">{informationName(item, t)}</p>

        {/* Text, never a link. What was reported may be a phishing address. */}
        <div className="mt-3 rounded-control bg-surface-muted px-3 py-2 wrap-anywhere">
          <p className="text-body whitespace-pre-line text-ink-900">{item.valueText}</p>
          {item.sourceUrl === null ? null : (
            <p className="mt-1">
              {t.admin.source}: {item.sourceUrl}
            </p>
          )}
        </div>
        {item.editedSinceReported ? (
          <p className="mt-2">{t.admin.editedSinceReported}</p>
        ) : null}
      </WorkCell>

      <WorkCell>
        <p className="@max-3xl:mt-3">
          {t.admin.openReports(item.openReports)}
          {/* People, not reports: the number that cannot be run up by one person. A report
              whose author closed their account counts nobody. */}
          {item.distinctReporters === 0
            ? null
            : ` ${t.admin.distinctReporters(item.distinctReporters)}`}
        </p>
        <ul className="mt-3 space-y-3">
          {item.reports.map((report) => (
            <li key={report.id}>
              <p className="font-medium text-ink-900">{t.reportReason[report.reason]}</p>
              {report.detail === null ? null : (
                <p className="whitespace-pre-line wrap-anywhere">{report.detail}</p>
              )}
              <p className="text-ink-500">
                <Moment at={report.createdAt} />
              </p>
            </li>
          ))}
        </ul>
      </WorkCell>

      <WorkCell>
        <div className="space-y-4 @max-3xl:mt-4">
          {item.quarantinedAt === null ? (
            <WithholdForm item={item} locale={locale} dictionary={t} />
          ) : (
            <div>
              <p className="font-medium text-caution-900">
                {t.admin.withheldSince(momentText(item.quarantinedAt))}
              </p>
              <p className="wrap-anywhere">
                {item.quarantineNote ?? t.safety.quarantinedNoReason}
              </p>
              <form action={releaseFieldAction} className="mt-2">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="fieldId" value={item.fieldId} />
                <button type="submit" className={BUTTON.secondary}>
                  {t.admin.release}
                </button>
              </form>
              <Disclosure summary={t.admin.changeReason} className="mt-2">
                <div className="mt-2">
                  <WithholdForm item={item} locale={locale} dictionary={t} />
                </div>
              </Disclosure>
            </div>
          )}

          <form action={handleReportAction} className="grid gap-2 border-t border-hairline pt-4">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="fieldId" value={item.fieldId} />
            <FormField label={t.admin.outcome} size="compact">
              {/* Only outcomes that recording makes true (RECORDABLE_REPORT_OUTCOMES). */}
              <select name="outcome" className={INPUT}>
                {RECORDABLE_REPORT_OUTCOMES.map((outcome) => (
                  <option key={outcome} value={outcome}>
                    {t.reportOutcome[outcome]}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t.admin.outcomeNote} size="compact">
              <input type="text" name="outcomeNote" className={INPUT} />
            </FormField>
            <button type="submit" className={BUTTON.secondary}>
              {t.admin.recordDecision}
            </button>
          </form>
        </div>
      </WorkCell>
    </WorkRow>
  )
}

const BUTTON = {
  secondary: buttonClass('secondary', {
    size: 'compact',
    className: 'justify-self-start max-lg:min-h-11',
  }),
  caution: buttonClass('caution', {
    size: 'compact',
    className: 'justify-self-start max-lg:min-h-11',
  }),
}

function WithholdForm({
  item,
  locale,
  dictionary: t,
}: {
  item: ReportedField
  locale: string
  dictionary: Dictionary
}) {
  return (
    <form action={quarantineFieldAction} className="grid gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="fieldId" value={item.fieldId} />
      <FormField label={t.admin.quarantineReason} size="compact">
        <input
          type="text"
          name="quarantineNote"
          defaultValue={item.quarantineNote ?? ''}
          className={INPUT}
        />
      </FormField>
      <button type="submit" className={BUTTON.caution}>
        {item.quarantinedAt === null ? t.admin.quarantine : t.admin.changeReason}
      </button>
    </form>
  )
}
