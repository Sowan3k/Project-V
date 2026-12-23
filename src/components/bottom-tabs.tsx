import { headers } from 'next/headers'
import Link from 'next/link'

import type { Dictionary } from '@/i18n/dictionaries/en'
import { PATH_HEADER } from '@/middleware'
import { currentViewer } from '@/server/auth'

/**
 * The phone's section links, fixed within reach of a thumb. The active tab is read from the
 * request path that the middleware sets, so the bar needs no client code.
 */
export async function BottomTabs({
  dictionary: t,
  locale,
}: {
  dictionary: Dictionary
  locale: string
}) {
  const viewer = await currentViewer()
  const pathname = (await headers()).get(PATH_HEADER) ?? ''

  const tabs = [
    {
      id: 'explore',
      href: `/${locale}/routes`,
      label: t.nav.explore,
      icon: <ExploreIcon />,
    },
    {
      id: 'journey',
      href: `/${locale}/journeys`,
      label: t.nav.myJourney,
      icon: <JourneyIcon />,
    },
    {
      id: 'updates',
      href: `/${locale}/updates`,
      label: t.nav.updates,
      icon: <UpdatesIcon />,
    },
    {
      /*
       * Phase 12F pointed this at the signed-in person's *public contributor page*, because
       * that was the only page about them that existed. Phase 13 added `/account`, and a tab
       * labelled "Account" that lands on a public profile is the wrong destination now that a
       * private one exists — what is stored about you, and how to leave, are both there, and
       * the account page links out to the public page in one tap.
       *
       * On a phone this bar is the only navigation, so this is the sole route to either.
       */
      id: 'account',
      href: viewer === null ? `/${locale}/signin` : `/${locale}/account`,
      label: viewer === null ? t.auth.signIn : t.nav.account,
      icon: <AccountIcon />,
    },
  ]

  return (
    <nav
      aria-label={t.nav.phoneNavigation}
      /*
       * `md:hidden`, not `lg:hidden`. A tablet has room for the header navigation and gets the
       * two-panel composition beside it; a bar pinned across the bottom of a 768px screen
       * would be taking a whole row of a layout that does not need it.
       */
      className="fixed inset-x-0 bottom-0 z-40 vx-glass border-t border-hairline md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="flex">
        {tabs.map((tab) => {
          // Prefix rather than equality: /routes/<slug> and /routes/new are both Explore. A
          // reader's own plan for a route lives under that route, but it is their journey.
          const own = /\/routes\/[^/]+\/journey$/.test(pathname)
          const active = own
            ? tab.id === 'journey'
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
          return (
            <li key={tab.id} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-2 pt-2 pb-1.5 text-micro transition-colors duration-150 active:bg-surface-muted ${
                  active ? 'font-semibold text-brand-700' : 'text-ink-700'
                }`}
              >
                <span aria-hidden="true">{tab.icon}</span>
                <span>{tab.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/*
 * Four marks, drawn here rather than imported.
 *
 * They are fixed navigation furniture — no route data reaches them and they render identically
 * for every destination — which is the case invariant 24 permits without qualification, in the
 * same way as the brand mark. Colour never carries the active state on its own: the label is
 * bold, `aria-current` is set, and the icon is beside a word (§10.4).
 */

/** A compass rose: find your way. */
function ExploreIcon() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" className="shrink-0">
      <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M13 7 L11 11 L7 13 L9 9 Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** A road with a marker on it: the journey, which is a route plus where you are on it. */
function JourneyIcon() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" className="shrink-0">
      <path
        d="M4 17 C 4 12, 10 12, 10 8 C 10 4.5, 13.5 3.5, 16 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="10" cy="8" r="2.4" fill="currentColor" />
    </svg>
  )
}

/** A page with lines on it and a fold: what changed, written down. No dot, no count (§35). */
function UpdatesIcon() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" className="shrink-0">
      <path d="M5 3.5h7l3 3v10H5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 3.5v3h3" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M7.5 10h5M7.5 13h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/** A person. Deliberately plain — there is no avatar, because there is no photograph (§24.3). */
function AccountIcon() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" className="shrink-0">
      <circle cx="10" cy="7" r="3.2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M4.2 16.5c0-2.9 2.6-4.6 5.8-4.6s5.8 1.7 5.8 4.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
