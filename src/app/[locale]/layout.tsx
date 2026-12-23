import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono, Mina, Playfair_Display } from 'next/font/google'
import { notFound } from 'next/navigation'

import { BottomTabs } from '@/components/bottom-tabs'
import { PageGround } from '@/components/page-ground'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { LOCALES, LOCALE_HTML_LANG, isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'

import '../globals.css'

/**
 * Root layout.
 *
 * It lives under `[locale]` rather than at `src/app/` so `<html lang>` is always the
 * locale actually being rendered — the scaffolding that lets Bangla be added without
 * rework (CLAUDE.md §4).
 */

/**
 * Typefaces: the theme's three, and one for the Bengali.
 *
 * **Mina, for the Bengali.** The brand name and the headline are Bengali and lead the page. Its
 * strokes keep one width and end in square cuts, as the V, E and X of the mark do.
 *
 * **Playfair Display, for page titles and section headings.** Large text only: its thin strokes
 * are lost at reading size.
 *
 * **Inter, for everything else.** Stage names, dates and money at 13 to 16px.
 *
 * **JetBrains Mono, for codes and columns of figures.** Not loaded ahead, because most pages
 * have none.
 *
 * All are self-hosted by `next/font` at build time and subset to their script: no request to
 * Google, and a fallback with matched metrics so the late swap does not move the page.
 */
const interfaceFont = Inter({
  subsets: ['latin'],
  variable: '--font-interface',
  display: 'swap',
})

const displayFont = Playfair_Display({
  weight: '600',
  subsets: ['latin'],
  variable: '--font-display-face',
  display: 'swap',
})

const monoFont = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono-face',
  display: 'swap',
  preload: false,
})

const bengaliFont = Mina({
  weight: '700',
  subsets: ['bengali'],
  variable: '--font-bengali-face',
  display: 'swap',
})

/**
 * The public origin, for absolute URLs in metadata.
 *
 * Deliberately not a constant: `NEXT_PUBLIC_SITE_URL` is read at render rather than at module
 * load so a deployment can change the domain without a rebuild.
 */
function siteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL
  if (configured !== undefined && configured !== '') return configured

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel !== undefined && vercel !== '') return `https://${vercel}`

  return 'http://localhost:3000'
}

export function generateStaticParams(): { locale: string }[] {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)

  return {
    /*
     * **The absolute origin every other URL in the metadata is resolved against** — Phase 12G.
     *
     * Without it Next resolves Open Graph and canonical URLs against `localhost:3000` and
     * warns at build time. A link shared to Facebook, WhatsApp or Slack — which is how a
     * student sends a route to another student, and the main way this product is likely to
     * spread — would carry a preview pointing at the sharer's own machine.
     *
     * Three sources, in order of how much they can be trusted:
     *
     *   `NEXT_PUBLIC_SITE_URL`  the real public origin, once there is a domain (owner item B2).
     *   `VERCEL_PROJECT_PRODUCTION_URL`  Vercel's stable production hostname — the same for
     *                           every deployment, unlike `VERCEL_URL`, which is unique per
     *                           deployment and would make a shared preview link rot.
     *   localhost               development only.
     *
     * `https://` is prepended rather than assumed: Vercel supplies bare hostnames.
     */
    metadataBase: new URL(siteOrigin()),

    // A template, so every page supplies its own subject and the brand comes along.
    // Before Phase 12 every page in the application shared one title, which made browser
    // tabs, history and bookmarks useless the moment a reader had two routes open.
    title: {
      default: `${t.brand.nameEn} — ${t.brand.tagline}`,
      template: `%s — ${t.brand.nameEn}`,
    },
    description: t.meta.description,
    applicationName: t.brand.nameEn,
    // Phase 0 set `index: false` because there was nothing to index, with a note that Phase 5
    // would open it. Phase 5 opened the read path and this was missed until now: search,
    // ribbons, roads, steps, fields and history have all been readable and unlisted since.
    //
    // Indexing is turned on for the read path only. `/admin` and `/journeys` are excluded in
    // robots.ts — a moderation queue has no business in a search index, and a private journey
    // page is behind a session and would be indexed as a sign-in prompt at best.
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      siteName: t.brand.nameEn,
      title: `${t.brand.nameEn} — ${t.brand.tagline}`,
      description: t.meta.description,
      locale: LOCALE_HTML_LANG[locale],
    },
  }
}

/**
 * Viewport and browser chrome — Phase 12.
 *
 * `themeColor` matches the icon's field so a phone browser's chrome continues the page rather
 * than framing it. Next requires it here rather than in `metadata`, and says so at build time.
 *
 * The viewport itself is left at Next's default deliberately: no `maximum-scale`, no
 * `user-scalable=no`. Pinch-zoom is how a great many people read on a phone, and disabling it
 * is one of the most common accessibility failures on the mobile web.
 */
export const viewport: Viewport = {
  themeColor: '#e9e4d8',
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  const t = await getDictionary(locale)

  return (
    <html
      lang={LOCALE_HTML_LANG[locale]}
      className={`${interfaceFont.variable} ${displayFont.variable} ${monoFont.variable} ${bengaliFont.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2 focus:text-brand-700 focus:shadow"
        >
          {t.common.skipToContent}
        </a>
        <div className="relative isolate flex min-h-dvh flex-col">
          <PageGround />
          <div className="vx-persist sticky top-0 z-40">
            <SiteHeader dictionary={t} locale={locale} />
          </div>
          <main id="main" className="vx-enter flex-1">
            {children}
          </main>
          {/* `pb-16` on the shell, not on the footer: the bar is `position: fixed`, so it is
              out of flow and would otherwise sit on top of the last thing on the page. The
              padding is removed at `md`, where the bar is hidden. */}
          <div className="pb-16 md:pb-0">
            <SiteFooter dictionary={t} locale={locale} />
          </div>
        </div>
        <BottomTabs dictionary={t} locale={locale} />
      </body>
    </html>
  )
}
