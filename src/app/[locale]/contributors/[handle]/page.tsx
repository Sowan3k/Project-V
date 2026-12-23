import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageCanvas } from '@/components/layout'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { getContributorHistory } from '@/server/contributors/read'

/**
 * What one handle has done here, as plain counts (FR-43, §25). No score, level or ratio, and
 * nothing about the person: the generated handle is the whole identity shown.
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>
}): Promise<Metadata> {
  const { handle } = await params
  const history = await getContributorHistory(handle)
  return history === null ? {} : { title: history.handle }
}

export default async function ContributorPage({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>
}) {
  const { locale, handle } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const history = await getContributorHistory(handle)
  if (!history) notFound()

  const { contributionCount, confirmedContributionCount, confirmationsGiven } = history
  const since = history.firstContributionAt?.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const record = [
    contributionCount > 0 && t.contribute.contributionsLabel(contributionCount),
    confirmedContributionCount > 0 &&
      t.contribute.confirmedByOthersLabel(confirmedContributionCount),
    confirmationsGiven > 0 && t.contribute.confirmationsGivenLabel(confirmationsGiven),
    since !== undefined && t.contribute.contributorSince(since),
  ].filter((line) => line !== false)

  return (
    <PageCanvas sheet="narrow" className="py-10">
      {/* A generated code, not a name, so it keeps the reading face and its plain figures. */}
      <h1 className="font-sans text-title font-semibold tracking-tight wrap-anywhere text-ink-900">
        {history.handle}
      </h1>
      {record.length === 0 ? (
        <p className="mt-6 border-t border-hairline pt-4 text-body text-ink-900">
          {t.contribute.newContributor}
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
          {record.map((line) => (
            <li key={line} className="py-3 text-body text-ink-900">
              {line}
            </li>
          ))}
        </ul>
      )}
    </PageCanvas>
  )
}
