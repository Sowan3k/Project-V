'use client'

import Link from 'next/link'

import { buttonClass } from '@/components/ui'

import { PageCanvas } from '@/components/layout'

/**
 * What a reader sees when a page fails. A client component because Next requires it. It shows
 * the digest and nothing else about the failure, so no internal detail reaches a public page.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <PageCanvas sheet="narrow" className="py-12 sm:py-16">
      <h1 className="text-title font-semibold text-ink-900">This page did not load</h1>
      <p className="mt-3 max-w-prose text-panel text-ink-700">
        The fault is ours. Your saved progress is not affected.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonClass()}>
          Try again
        </button>
        <Link href="/en" className={buttonClass('secondary')}>
          Home
        </Link>
      </div>
      {error.digest === undefined ? null : (
        <p className="mt-6 text-meta text-ink-500">
          Error code: <code className="font-mono">{error.digest}</code>
        </p>
      )}
    </PageCanvas>
  )
}
