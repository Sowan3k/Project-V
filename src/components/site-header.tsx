import Link from 'next/link'

import { PAGE_GUTTER } from '@/components/layout'
import { BrandLockup } from '@/components/ui'
import { UserRole } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { currentViewer, signOut } from '@/server/auth'

const NAV_LINK =
  'inline-flex min-h-11 items-center rounded-control px-3 text-body font-medium text-white/85 hover:bg-white/10 hover:text-white'
const MENU_ITEM =
  'flex min-h-11 w-full items-center rounded-control px-3 text-left text-body text-ink-900 hover:bg-surface-muted'

/**
 * The shell header: one row at every width, on the same edges as the full-width route screens. Below the tablet breakpoint the bottom tabs carry the
 * section links. A viewer is shown by handle only; the moderation link appears for administrators
 * and is not the protection, which each admin page checks for itself.
 */
export async function SiteHeader({
  dictionary: t,
  locale,
}: {
  dictionary: Dictionary
  locale: string
}) {
  const viewer = await currentViewer()

  return (
    <header className="vx-glass-deep vx-header h-(--shell-header)">
      <div className={`flex h-full items-center justify-between gap-x-4 ${PAGE_GUTTER}`}>
        <Link href={`/${locale}`} className="shrink-0" aria-label={t.brand.nameEn}>
          <BrandLockup nameBn={t.brand.nameBn} nameEn={t.brand.nameEn} tone="inverse" />
        </Link>
        <nav aria-label={t.common.primaryNavigation} className="-mr-3 flex items-center lg:gap-x-2">
          <div className="hidden items-center md:flex lg:gap-x-2">
            <Link href={`/${locale}/routes`} className={NAV_LINK}>
              {t.nav.routes}
            </Link>
            {viewer === null ? null : (
              <Link href={`/${locale}/journeys`} className={NAV_LINK}>
                {t.nav.myJourney}
              </Link>
            )}
            <Link href={`/${locale}/updates`} className={NAV_LINK}>
              {t.nav.updates}
            </Link>
            <Link href={`/${locale}/how-it-works`} className={NAV_LINK}>
              {t.nav.howItWorks}
            </Link>
          </div>
          {viewer === null ? (
            <Link href={`/${locale}/signin`} className={NAV_LINK}>
              {t.auth.signIn}
            </Link>
          ) : (
            <details className="group relative">
              <summary className={`${NAV_LINK} cursor-pointer list-none gap-1.5`}>
                {t.nav.account}
                <svg
                  viewBox="0 0 12 12"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                  className="transition-transform duration-200 group-open:rotate-180"
                >
                  <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
                </svg>
              </summary>
              {/* Plain anchors: a full page load closes the menu, which a client-side one would not. */}
              <div className="absolute top-full right-3 z-10 w-60 rounded-panel border border-hairline bg-surface p-1.5 shadow-raised">
                <a
                  href={`/${locale}/contributors/${encodeURIComponent(viewer.handle)}`}
                  className={MENU_ITEM}
                  title={t.auth.handleExplainer}
                >
                  <span className="truncate">{viewer.handle}</span>
                </a>
                <a href={`/${locale}/account`} className={MENU_ITEM}>
                  {t.nav.account}
                </a>
                {viewer.role === UserRole.admin ? (
                  <a href={`/${locale}/admin/reports`} className={MENU_ITEM}>
                    {t.nav.moderation}
                  </a>
                ) : null}
                <form
                  action={async () => {
                    'use server'
                    await signOut({ redirectTo: `/${locale}` })
                  }}
                  className="mt-1.5 border-t border-hairline pt-1.5"
                >
                  <button type="submit" className={MENU_ITEM}>
                    {t.auth.signOut}
                  </button>
                </form>
              </div>
            </details>
          )}
        </nav>
      </div>
    </header>
  )
}
