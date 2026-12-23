import { PageCanvas } from '@/components/layout'
import { LinkButton } from '@/components/ui'
import { DEFAULT_LOCALE } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'

/** Shown for a missing route and, through `[...rest]`, for any mistyped address. */
export default async function NotFound() {
  const t = await getDictionary(DEFAULT_LOCALE)

  return (
    <PageCanvas sheet="narrow" className="py-12 sm:py-16">
      <h1 className="text-title font-semibold text-ink-900">{t.notFound.title}</h1>
      <p className="mt-3 max-w-prose text-panel text-ink-700">{t.notFound.body}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <LinkButton href={`/${DEFAULT_LOCALE}/routes`}>{t.landing.findMyRoute}</LinkButton>
        <LinkButton href={`/${DEFAULT_LOCALE}`} tone="secondary">
          {t.nav.home}
        </LinkButton>
      </div>
    </PageCanvas>
  )
}
