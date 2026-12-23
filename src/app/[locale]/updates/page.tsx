import type { Metadata } from 'next'

import { PageCanvas } from '@/components/layout'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'

import { UpdatesView } from './updates-view'

/** Updates, all routes. The other three tabs are in `[tab]/page.tsx`. */
export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  return { title: t.meta.updatesTitle }
}

export default function UpdatesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <PageCanvas className="py-8">
      <UpdatesView params={params} searchParams={searchParams} tab="all" />
    </PageCanvas>
  )
}
