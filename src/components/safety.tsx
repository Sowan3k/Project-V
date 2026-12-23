import Link from 'next/link'

import { reportFieldAction } from '@/app/[locale]/routes/[slug]/safety-actions'
import { CONTROL, DISCLOSURE, FORM, RadioRows, submitClass } from '@/components/form-parts'
import { Disclosure, FormField } from '@/components/ui'
import { REPORT_REASONS } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import type { FieldView, RouteDetail, StepView } from '@/server/routes/read'

/**
 * Report something dangerous, and the notice shown where a value is withheld. FR-35, FR-36,
 * FR-37, §23.
 */

/** Any signed-in reader can report. Nothing about the information changes. */
export function ReportAction({
  field,
  step,
  route,
  locale,
  dictionary: t,
}: {
  field: FieldView
  step: StepView
  route: RouteDetail
  locale: string
  dictionary: Dictionary
}) {
  return (
    <Disclosure
      summary={t.safety.report}
      tone="caution"
      className={DISCLOSURE}
    >
      <form action={reportFieldAction} className={FORM}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="slug" value={route.slug} />
        <input type="hidden" name="stepId" value={step.id} />
        <input type="hidden" name="fieldId" value={field.id} />

        {/* Sends wrong or outdated information to the faster action (§23.1). */}
        <p className="text-meta text-ink-700">{t.safety.reportVsChallenge}</p>

        <RadioRows
          name="reportReason"
          legend={t.safety.reportWhatTitle}
          choices={REPORT_REASONS.map((reason) => ({
            value: reason,
            title: t.reportReason[reason],
            description: t.safety.reportReasonDetail[reason],
          }))}
        />

        <FormField label={t.safety.reportDetail} hint={t.safety.reportDetailHint} size="compact">
          <textarea name="reportDetail" rows={3} className={CONTROL} />
        </FormField>

        <button type="submit" className={submitClass('caution')}>
          {t.safety.submitReport}
        </button>

        <p className="text-meta text-ink-500">
          {t.safety.reportNotPublic}{' '}
          <Link
            href={`/${locale}/how-it-works#safety`}
            className="text-brand-700 underline decoration-hairline underline-offset-2 hover:decoration-current"
          >
            {t.safety.whatHappensTitle}
          </Link>
        </p>
      </form>
    </Disclosure>
  )
}

/**
 * Shown in place of a withheld value (FR-36, §23.2). The read layer never sends the value, so
 * it is absent from the page rather than hidden. The notice says so, why, and that nothing
 * was deleted.
 */
export function QuarantineNotice({
  field,
  dictionary: t,
}: {
  field: FieldView
  dictionary: Dictionary
}) {
  if (!field.quarantined) return null

  return (
    <div className="mt-1 rounded-control bg-caution-50 px-3 py-2 text-meta text-ink-700">
      <p className="font-medium text-caution-900">{t.safety.quarantinedTitle}</p>
      <p className="mt-1">{t.safety.quarantinedBody}</p>
      <p className="mt-1">
        {t.safety.quarantineNote}: {field.quarantineNote ?? t.safety.quarantinedNoReason}
      </p>
      {/* §42.5: containment is not a guarantee about anything else on the page. */}
      <p className="mt-1">{t.safety.quarantineNotAGuarantee}</p>
    </div>
  )
}
