'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

/** A reader's own plan for a route lives under that route, but it belongs to their journeys. */
const OWN_PLAN = /\/routes\/[^/]+\/journey$/

/**
 * A section link that knows whether it is the current one. The shell is not drawn again when a
 * reader moves between pages, so the server alone would mark the first page they opened and
 * leave the mark there. The server still draws the right mark without a script.
 */
export function NavLink({
  href,
  className,
  children,
}: {
  href: string
  className: string
  children: ReactNode
}) {
  const pathname = usePathname()
  const current = OWN_PLAN.test(pathname)
    ? href.endsWith('/journeys')
    : pathname === href || pathname.startsWith(`${href}/`)
  return (
    <Link href={href} aria-current={current ? 'page' : undefined} className={className}>
      {children}
    </Link>
  )
}
