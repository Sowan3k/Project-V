import Link from 'next/link'

import { PAGE_GUTTER } from '@/components/layout'
import { NavLink } from '@/components/nav-link'
import { BrandLockup } from '@/components/ui'
import { UserRole } from '@/domain/enums'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { currentViewer, signOut } from '@/server/auth'

const NAV_LINK =
  'relative inline-flex min-h-11 items-center rounded-control px-3 text-body font-medium text-ink-700 hover:bg-hairline/50 hover:text-ink-900'
/** The bar of the mark, under the page a reader is on. */
const CURRENT =
  'after:absolute after:inset-x-3 after:bottom-1.5 after:hidden after:h-0.5 after:rounded-full after:bg-accent aria-[current=page]:text-ink-900 aria-[current=page]:after:block'
const SECTION = `${NAV_LINK} ${CURRENT}`
const MENU_ITEM =
  'flex min-h-11 w-full items-center rounded-control px-3 text-left text-body text-ink-900 hover:bg-surface-muted'

/**
 * The shell header: one row at every width, on the same edges as the full-width route screens.
 * Below the tablet breakpoint the bottom tabs carry the section links. It is one element, because
 * its blur reads nothing through a parent that carries a view transition name. A viewer is shown by handle only; the moderation link appears for administrators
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
    <header className="vx-persist vx-glass-deep vx-header sticky top-0 z-40 h-(--shell-header)">
      <div className={`flex h-full items-center justify-between gap-x-4 ${PAGE_GUTTER}`}>
        <Link href={`/${locale}`} className="shrink-0" aria-label={t.brand.nameEn}>
          <BrandLockup nameBn={t.brand.nameBn} nameEn={t.brand.nameEn} />
        </Link>
        <nav aria-label={t.common.primaryNavigation} className="-mr-3 flex items-center lg:gap-x-2">
          <div className="hidden items-center md:flex lg:gap-x-2">
            <NavLink href={`/${locale}/routes`} className={SECTION}>
              {t.nav.routes}
            </NavLink>
            {viewer === null ? null : (
              <NavLink href={`/${locale}/journeys`} className={SECTION}>
                {t.nav.myJourney}
              </NavLink>
            )}
            <NavLink href={`/${locale}/updates`} className={SECTION}>
              {t.nav.updates}
            </NavLink>
            <NavLink href={`/${locale}/how-it-works`} className={SECTION}>
              {t.nav.howItWorks}
            </NavLink>
          </div>
          {viewer === null ? (
            <NavLink href={`/${locale}/signin`} className={SECTION}>
              {t.auth.signIn}
            </NavLink>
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
