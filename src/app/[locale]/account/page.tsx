import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { PageCanvas } from '@/components/layout'
import { Caution } from '@/components/trust'
import { buttonClass, inputClass } from '@/components/ui'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { currentViewer } from '@/server/auth'
import { reportsFiledBy } from '@/server/safety/service'

import { closeAccountAction } from './actions'

/**
 * Everything stored about this person, the reports they filed, and the way out (FR-26, BR-16).
 *
 * The list of what is kept must stay complete. Without a viewer this is a 404 rather than a
 * sign-in redirect, so nobody can learn from it whether an account exists.
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  return {
    title: t.account.title,
    // robots.ts excludes the path as well.
    robots: { index: false, follow: false },
  }
}

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const viewer = await currentViewer()
  if (viewer === null) notFound()

  const query = await searchParams
  const mismatch = query.confirm === 'mismatch'
  const reports = await reportsFiledBy({ userId: viewer.id })

  const kept = [
    [t.account.keepsHandleLabel, t.account.keepsHandle],
    [t.account.keepsEmailLabel, t.account.keepsEmail],
    [t.account.keepsJourneysLabel, t.account.keepsJourneys],
    [t.account.keepsContributionsLabel, t.account.keepsContributions],
  ] as const

  return (
    <PageCanvas sheet="narrow" className="py-10">
      <div className="max-w-160">
        <h1 className="text-title font-semibold tracking-tight text-ink-900">{t.account.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 text-body text-ink-700">
          <span className="wrap-anywhere">{viewer.handle}</span>
          <Link
            href={`/${locale}/contributors/${encodeURIComponent(viewer.handle)}`}
            className="inline-flex min-h-11 items-center font-medium text-brand-700 hover:underline"
          >
            {t.account.viewPublicPage}
          </Link>
        </p>

        <Section title={t.account.whatWeKeepTitle}>
          <dl className="divide-y divide-hairline">
            {kept.map(([label, value]) => (
              <div key={label} className="grid gap-x-6 py-3 sm:grid-cols-4">
                <dt className="text-body font-medium text-ink-900">{label}</dt>
                <dd className="text-body text-ink-700 sm:col-span-3">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-hairline pt-3 text-body text-ink-900">
            {t.account.keepsNothingElse}
          </p>
        </Section>

        {/* Scoped by this viewer's id. The moderator's note is never read here. */}
        {reports.length === 0 ? null : (
          <Section title={t.account.reportsTitle}>
            <ul className="divide-y divide-hairline">
              {reports.map((report) => (
                <li key={report.id} className="py-3">
                  <p className="text-body font-medium text-ink-900">
                    {t.reportReason[report.reason]}
                  </p>
                  <Link
                    href={`/${locale}/routes/${report.routeSlug}?step=${encodeURIComponent(report.stepId)}#route-step-info`}
                    className="inline-flex min-h-11 items-center text-body text-brand-700 hover:underline"
                  >
                    {report.routeTitle} · {report.stepLabel}
                  </Link>
                  <p className="text-meta text-ink-700">
                    {report.handledAt === null
                      ? t.account.reportOpen
                      : `${t.account.reportHandled(isoDate(report.handledAt))}${
                          report.outcome === null ? '' : `: ${t.reportOutcome[report.outcome]}`
                        }`}
                  </p>
                  <p className="text-meta text-ink-500">
                    {t.account.reportFiledOn(isoDate(report.createdAt))}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {/* Last, and behind a typed word, because nothing here can be undone. */}
        <Section title={t.account.closeTitle}>
          <p className="text-body text-ink-900">{t.account.closeLede}</p>
          <h3 className="mt-5 text-body font-semibold text-ink-900">
            {t.account.closeDestroysTitle}
          </h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-body text-ink-700">
            <li>{t.account.closeDestroysEmail}</li>
            <li>{t.account.closeDestroysSessions}</li>
            <li>{t.account.closeDestroysJourneys}</li>
          </ul>
          <h3 className="mt-5 text-body font-semibold text-ink-900">{t.account.closeKeepsTitle}</h3>
          <p className="mt-1 text-body text-ink-700">{t.account.closeKeepsContributions}</p>

          {mismatch ? (
            <div className="mt-5">
              <Caution>{t.account.closeConfirmationMismatch}</Caution>
            </div>
          ) : null}

          <form action={closeAccountAction} className="mt-6">
            <input type="hidden" name="locale" value={locale} />
            <label htmlFor="close-confirmation" className="block text-body font-medium text-ink-900">
              {t.account.closeConfirmationLabel}
            </label>
            {/* No placeholder: a word that can be copied off the field is not a confirmation. */}
            <input
              id="close-confirmation"
              type="text"
              name="confirmation"
              required
              autoComplete="off"
              className={inputClass('default', 'max-w-xs')}
            />
            <button type="submit" className={buttonClass('caution', { className: 'vx-press mt-4' })}>
              {t.account.closeButton}
            </button>
          </form>
        </Section>
      </div>
    </PageCanvas>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10 border-t border-hairline pt-6">
      <h2 className="mb-3 text-panel font-semibold text-ink-900">{title}</h2>
      {children}
    </section>
  )
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}
