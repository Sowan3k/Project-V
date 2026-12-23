import Link from 'next/link'

import { PageCanvas } from '@/components/layout'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { SUPPORT_URL } from '@/lib/support'

const LINK =
  'inline-flex min-h-11 items-center underline decoration-hairline underline-offset-4 hover:text-ink-900 hover:decoration-current md:min-h-8'

/** What this is not, and four links. The support link is a plain outbound link and nothing more. */
export function SiteFooter({ dictionary: t, locale }: { dictionary: Dictionary; locale: string }) {
  return (
    <footer className="border-t border-hairline bg-surface-muted">
      <PageCanvas sheet="none" className="flex flex-wrap items-center justify-between gap-x-10 gap-y-2 py-6 text-meta text-ink-500">
        <p>{t.footer.notAnAgency}</p>
        <p className="flex flex-wrap gap-x-6">
          <Link href={`/${locale}/how-it-works`} className={LINK}>
            {t.nav.howItWorks}
          </Link>
          <Link href={`/${locale}/privacy`} className={LINK}>
            {t.footer.privacy}
          </Link>
          <Link href={`/${locale}/terms`} className={LINK}>
            {t.footer.terms}
          </Link>
          <a
            href={SUPPORT_URL}
            target="_blank"
            rel="noreferrer noopener external"
            className={LINK}
          >
            {t.footer.support}
            <span className="sr-only"> {t.footer.supportOpensExternal}</span>
          </a>
          <button type="button" data-ground-toggle className={`vx-script ${LINK}`}>
            <span>{t.footer.pauseGround}</span>
            <span>{t.footer.playGround}</span>
          </button>
        </p>
      </PageCanvas>
    </footer>
  )
}
