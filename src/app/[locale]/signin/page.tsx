import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { PageCanvas } from '@/components/layout'
import { Button } from '@/components/ui'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { currentViewer, signIn } from '@/server/auth'
import { safeInternalRedirect } from '@/server/auth/safe-redirect'

/** Sign in with Google. What is kept is said here, before anyone clicks. Reading never needs it. */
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
    title: t.meta.signInTitle,
    // noindex, and not only a robots.txt disallow.** A disallow asks a crawler not to
    // *fetch* the page; it does not stop the URL being indexed from a link elsewhere, and an
    // indexed journey URL would advertise that a private page exists at a guessable address.
    // This is the directive that actually keeps it out of a search index (invariant 5).
    robots: { index: false, follow: false },
  }
}

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  const query = await searchParams
  const requested = Array.isArray(query.next) ? query.next[0] : query.next
  /**
   * Only internal pages of this application — audit F14.
   *
   * This used to be `startsWith('/') && !startsWith('//')`, which a backslash walks straight
   * through: browsers normalise `/\evil.example` into `//evil.example` and leave the site.
   * An open redirect on a sign-in page is how a phishing link borrows somebody else's
   * domain, and this platform warns readers about exactly that (FR-64, invariant 10), so
   * validation is done by the URL parser rather than by string prefix. See
   * `src/server/auth/safe-redirect.ts`.
   */
  const next = safeInternalRedirect(requested, locale)

  if (await currentViewer()) redirect(next)

  const configured = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET)

  return (
    <PageCanvas sheet="narrow" className="py-8 sm:py-10">
      <h1 className="text-title font-semibold text-ink-900">{t.auth.signInTitle}</h1>
      <p className="mt-3 max-w-prose text-panel text-ink-700">{t.auth.signInLede}</p>

      {configured ? (
        <form
          action={async () => {
            'use server'
            await signIn('google', { redirectTo: next })
          }}
          className="mt-6"
        >
          <Button type="submit" className="vx-press w-full sm:w-auto sm:min-w-64">
            {t.auth.withGoogle}
          </Button>
        </form>
      ) : (
        <p className="mt-6 max-w-prose rounded-control border border-hairline bg-surface px-4 py-3 text-body text-ink-700">
          {t.auth.notConfigured}
        </p>
      )}

      <section className="mt-8 max-w-prose border-t border-hairline pt-6">
        <h2 className="text-panel font-semibold text-ink-900">{t.auth.whatWeStore}</h2>
        <p className="mt-1 text-body text-ink-700">{t.auth.whatWeStoreBody}</p>
        <Link
          href={`/${locale}/privacy`}
          className="inline-flex min-h-11 items-center text-body font-medium text-brand-700 underline decoration-control underline-offset-4 hover:decoration-current"
        >
          {t.footer.privacy}
        </Link>
      </section>
    </PageCanvas>
  )
}
