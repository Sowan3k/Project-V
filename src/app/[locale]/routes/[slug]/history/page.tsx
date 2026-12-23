import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContentColumn } from '@/components/layout'
import { LifecycleHistory, MergedFromList } from '@/components/lifecycle'
import { RouteContext } from '@/components/route-context'
import { RouteHistoryList } from '@/components/route-history'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { lifecycleHistory, mergedIntoThis } from '@/server/lifecycle/read'
import { getRouteBySlug, getRouteHistory } from '@/server/routes/read'

/** Every revision of the route, newest first, under the same route bar as the other tabs (FR-31). */
export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  const route = await getRouteBySlug(slug)
  if (route === null) return { title: t.notPublished.title }
  return { title: t.meta.routeHistory(route.title), description: route.summary ?? t.meta.description }
}

export default async function RouteHistoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const route = await getRouteBySlug(slug)
  if (!route) notFound()

  const [history, standing, mergedFrom] = await Promise.all([
    getRouteHistory(route.id),
    lifecycleHistory(route.id),
    mergedIntoThis(route.id),
  ])

  return (
    <RouteContext route={route} dictionary={t} locale={locale} tab="history">
      <ContentColumn width="wide">
        <h2 className="text-section font-semibold text-ink-900">{t.route.history}</h2>
        <p className="mt-1 text-body text-ink-700">
          {history.length === 0 ? t.route.historyEmpty : t.route.historyLede}
        </p>
        <RouteHistoryList entries={history} locale={locale} dictionary={t} />
        <MergedFromList routes={mergedFrom} locale={locale} dictionary={t} />
        <LifecycleHistory events={standing} locale={locale} dictionary={t} />
      </ContentColumn>
    </RouteContext>
  )
}
